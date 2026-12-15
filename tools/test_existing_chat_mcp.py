"""The SDK exposes existing-conversation guidance without starting a new chat or calling models."""
import asyncio
import json
from pathlib import Path
import unittest
from unittest.mock import patch
import companion_mcp


class ExistingChatTests(unittest.TestCase):
    def test_sdk_prompt_and_tools(self):
        async def check():
            with patch.object(companion_mcp,'call',side_effect=AssertionError('Prompt contacted device')):
                prompts=await companion_mcp.mcp.list_prompts()
                self.assertIn('doll_chat_companion',{p.name for p in prompts})
                result=await companion_mcp.mcp.get_prompt('doll_chat_companion',{})
            text='\n'.join(m.content.text for m in result.messages)
            tools={t.name for t in await companion_mcp.mcp.list_tools()}
            manifest=Path(__file__).resolve().parents[1]/'docs/ai/gen1.json'
            expected=json.loads(manifest.read_text(encoding='utf-8'))['tool_names']['stdio']
            self.assertEqual(tools,set(expected))
            for name in ('start_interaction','get_interaction_device_events','end_interaction',
                         'get_persona','get_feedback_preferences','acknowledge_chat_context'):
                self.assertIn(name,tools)
            for name in ('get_chat_context','get_settings_entry','get_installation_status','doll_get_status'):
                self.assertIn(name,tools)
                self.assertIn(name,text)
            for phrase in ('CURRENT chat','chat_id/session_id','最多20秒','不唤醒空闲聊天',
                           'receipt_id','saved_doll','simulation','宿主订阅'):
                self.assertIn(phrase,text)
        asyncio.run(check())


if __name__=='__main__':unittest.main()
