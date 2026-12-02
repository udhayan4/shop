import logging
from typing import Any, Dict, List, Optional
from groq import Groq, APIError, AuthenticationError, RateLimitError
from app.config import settings

logger = logging.getLogger("shopora.groq")


class GroqService:
    """Wrapper around the Groq Python SDK with error handling."""

    def __init__(self) -> None:
        self.api_key = settings.GROQ_API_KEY
        self.model = settings.GROQ_MODEL
        self._client: Optional[Groq] = None

    @property
    def client(self) -> Groq:
        if not self.api_key:
            raise RuntimeError("GROQ_API_KEY is not configured in environment.")
        if self._client is None:
            self._client = Groq(api_key=self.api_key)
        return self._client

    def chat_completion(
        self,
        messages: List[Dict[str, Any]],
        tools: Optional[List[Dict[str, Any]]] = None,
        temperature: float = 0.3,
        max_tokens: int = 1024,
    ) -> Any:
        try:
            kwargs: Dict[str, Any] = {
                "model": self.model,
                "messages": messages,
                "temperature": temperature,
                "max_tokens": max_tokens,
            }
            if tools:
                kwargs["tools"] = tools
                kwargs["tool_choice"] = "auto"

            return self.client.chat.completions.create(**kwargs)
        except AuthenticationError as exc:
            logger.error("Groq authentication failed: %s", exc)
            raise RuntimeError("Invalid Groq API key.") from exc
        except RateLimitError as exc:
            logger.warning("Groq rate limit hit: %s", exc)
            raise RuntimeError("AI service is temporarily busy. Please try again shortly.") from exc
        except APIError as exc:
            logger.error("Groq API error: %s", exc)
            raise RuntimeError("AI service encountered an error. Please try again.") from exc

    def test_connection(self) -> Dict[str, Any]:
        resp = self.chat_completion(
            messages=[
                {"role": "system", "content": "Reply with exactly: OK"},
                {"role": "user", "content": "Health check"},
            ],
            temperature=0.0,
            max_tokens=10,
        )
        content = resp.choices[0].message.content if resp.choices else ""
        return {
            "status": "connected",
            "model": self.model,
            "reply": (content or "").strip(),
        }


groq_service = GroqService()
