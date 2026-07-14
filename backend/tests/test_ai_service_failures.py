import unittest
from unittest.mock import patch

from app.ai_service import generate_diagram_from_prompt, parse_diagram_json


class TestAIServiceFailures(unittest.TestCase):
    def test_generate_diagram_from_prompt_raises_when_ai_generation_fails(self):
        with patch(
            "app.ai_service.request_ai_diagram",
            side_effect=RuntimeError("AI request failed"),
        ):
            with self.assertRaises(RuntimeError) as context:
                generate_diagram_from_prompt("Cybersecurity Roadmap")

        message = str(context.exception)
        self.assertIn("usable diagram", message)

    def test_parse_diagram_json_repairs_truncated_response(self):
        truncated = (
            '{"nodes":[{"id":"1","type":"circle","data":{"label":"Start","description":"Begin"}}],'
            '"edges":[{"id":"e1-2","source":"1","target":"2"}]'
        )

        parsed = parse_diagram_json(truncated)

        self.assertGreaterEqual(len(parsed.get("nodes", [])), 1)
        self.assertIsInstance(parsed.get("nodes"), list)


if __name__ == "__main__":
    unittest.main()
