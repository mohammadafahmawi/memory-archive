from crewai import Agent, Process, Task, Crew
from crewai.project import CrewBase, agent, crew, task
from core.tools import basic_llm


@CrewBase
class PhotoAnalysisCrew:
    agents_config = "config/agents.yaml"
    tasks_config = "config/tasks.yaml"

    @agent
    def photo_analyzer(self) -> Agent:
        return Agent(
            config=self.agents_config["photo_analyzer"],
            verbose=True,
            llm=basic_llm,
        )

    @task
    def photo_analysis_task(self) -> Task:
        return Task(
            config=self.tasks_config["photo_analysis_task"],
        )

    @crew
    def crew(self) -> Crew:
        return Crew(
            agents=self.agents,
            tasks=self.tasks,
            process=Process.sequential,
            verbose=True,
        )