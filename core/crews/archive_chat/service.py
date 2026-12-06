
import json
import re

from django.conf import settings

from .context import build_context


class AIDisabled(Exception):
    pass


def _parse(raw):
    text = str(raw).strip()
    match = re.search(r"\{.*\}", text, re.DOTALL)
    if match:
        try:
            data = json.loads(match.group(0))
            return str(data.get("answer", "")), list(data.get("sources", []))
        except ValueError:
            pass
    return text, []


def ask_archive(question):
    if not settings.AI_ENABLED:
        raise AIDisabled()

    from .crew import ArchiveChatCrew

    context, ids = build_context(question)
    result = ArchiveChatCrew().crew().kickoff(
        inputs={"question": question, "context": context}
    )
    answer, sources = _parse(getattr(result, "raw", result))
    return {"answer": answer, "sources": [s for s in sources if s in ids]}