from crewai import Agent, Crew, LLM, Process, Task
from crewai.project import CrewBase, agent, crew, task
from django.conf import settings


@CrewBase
class ArchiveChatCrew:
    agents_config = "config/agents.yaml"
    tasks_config = "config/tasks.yaml"

    def _llm(self):
        return LLM(
            model=settings.OPENAI_MODEL,
            temperature=settings.OPENAI_DEFAULT_TEMPERATURE,
            api_key=settings.OPENAI_APIKEY,
        )

    @agent
    def archive_assistant(self) -> Agent:
        return Agent(
            config=self.agents_config["archive_assistant"],
            llm=self._llm(),
            verbose=False,
        )

    @task
    def answer_task(self) -> Task:
        return Task(config=self.tasks_config["answer_task"])

    @crew
    def crew(self) -> Crew:
        return Crew(
            agents=self.agents,
            tasks=self.tasks,
            process=Process.sequential,
            verbose=False,
        )