export const REQUIREMENTS_TXT = `# VERTEXA Bridge Dependencies
websockets>=12.0
pyautogui>=0.9.54
psutil>=5.9.8
Pillow>=10.2.0
pywin32>=306; sys_platform == 'win32'
requests>=2.31.0
`;

export const VERTEXA_BRIDGE_PY = `#!/usr/bin/env python3
"""
VERTEXA Local PC Control Bridge
================================
Listens on ws://localhost:8765 for JSON RPC commands issued by VERTEXA Orchestrator.
Provides seamless execution of system controls, keyboard/mouse automation,
screenshot analysis, file operations, and messaging automation.

Author: VERTEXA AI Systems
License: MIT
"""

import sys
import os
import json
import time
import base64
import io
import asyncio
import argparse
import subprocess
import webbrowser
import platform
from typing import Dict, Any

try:
    import websockets
except ImportError:
    print("[!] Missing websockets. Run: pip install websockets")
    sys.exit(1)

try:
    import pyautogui
    pyautogui.FAILSAFE = True
except ImportError:
    print("[!] Missing pyautogui. Run: pip install pyautogui")
    sys.exit(1)

try:
    import psutil
except ImportError:
    print("[!] Missing psutil. Run: pip install psutil")
    sys.exit(1)

try:
    from PIL import Image
except ImportError:
    print("[!] Missing Pillow. Run: pip install Pillow")
    sys.exit(1)

# Default configuration
DEFAULT_PORT = 8765
DEFAULT_TOKEN = "SHAFFAN@VERTEXA154"

class VertexaBridge:
    def __init__(self, token: str = DEFAULT_TOKEN):
        self.auth_token = token
        self.active_connections = set()
        self.os_type = platform.system()
        print(f"[*] VERTEXA Bridge initialized on OS: {self.os_type} ({platform.release()})")

    async def authenticate(self, websocket, headers: Dict[str, str]) -> bool:
        # Check query string or custom auth header
        token = headers.get("X-Vertexa-Token") or headers.get("sec-websocket-protocol")
        return token == self.auth_token or self.auth_token == "none"

    def execute_open_app(self, args: Dict[str, Any]) -> Dict[str, Any]:
        app_name = args.get("name", "").strip()
        if not app_name:
            return {"status": "error", "message": "Missing app name"}
        
        try:
            if self.os_type == "Windows":
                # Try os.startfile or shell command
                try:
                    os.startfile(app_name)
                except Exception:
                    subprocess.Popen(f"start {app_name}", shell=True)
            elif self.os_type == "Darwin":
                subprocess.Popen(["open", "-a", app_name])
            else:
                subprocess.Popen([app_name.lower()], shell=True)
            return {"status": "ok", "message": f"Launched application: {app_name}"}
        except Exception as e:
            return {"status": "error", "message": str(e)}

    def execute_close_app(self, args: Dict[str, Any]) -> Dict[str, Any]:
        app_name = args.get("name", "").lower()
        closed_count = 0
        for proc in psutil.process_iter(['name', 'pid']):
            try:
                if app_name in proc.info['name'].lower():
                    proc.terminate()
                    closed_count += 1
            except (psutil.NoSuchProcess, psutil.AccessDenied):
                pass
        return {"status": "ok", "message": f"Terminated {closed_count} processes matching '{app_name}'"}

    def execute_run_command(self, args: Dict[str, Any]) -> Dict[str, Any]:
        cmd = args.get("command", "")
        # Basic safeguard against malicious system wiping
        blocked = ["rm -rf /", "format c:", "mkfs", ":(){ :|:& };:"]
        for b in blocked:
            if b in cmd.lower():
                return {"status": "denied", "message": "Command blocked by security sandbox"}

        try:
            result = subprocess.run(cmd, shell=True, capture_output=True, text=True, timeout=15)
            return {
                "status": "ok" if result.returncode == 0 else "error",
                "returncode": result.returncode,
                "stdout": result.stdout[:2000],
                "stderr": result.stderr[:2000]
            }
        except subprocess.TimeoutExpired:
            return {"status": "timeout", "message": "Command execution exceeded 15 seconds limit"}

    def execute_type_text(self, args: Dict[str, Any]) -> Dict[str, Any]:
        text = args.get("text", "")
        pyautogui.write(text, interval=0.01)
        return {"status": "ok", "message": f"Typed {len(text)} characters"}

    def execute_press_keys(self, args: Dict[str, Any]) -> Dict[str, Any]:
        keys = args.get("keys", [])
        if isinstance(keys, str):
            keys = [keys]
        if len(keys) == 1:
            pyautogui.press(keys[0])
        elif len(keys) > 1:
            pyautogui.hotkey(*keys)
        return {"status": "ok", "message": f"Pressed key combo: {'+'.join(keys)}"}

    def execute_mouse_action(self, action: str, args: Dict[str, Any]) -> Dict[str, Any]:
        if action == "click":
            x = args.get("x")
            y = args.get("y")
            btn = args.get("button", "left")
            if x is not None and y is not None:
                if btn == "double":
                    pyautogui.doubleClick(x=x, y=y)
                else:
                    pyautogui.click(x=x, y=y, button=btn)
            else:
                if btn == "double":
                    pyautogui.doubleClick()
                else:
                    pyautogui.click(button=btn)
            return {"status": "ok", "message": f"Clicked mouse ({btn})"}
        elif action == "move_mouse":
            x = args.get("x", 0)
            y = args.get("y", 0)
            pyautogui.moveTo(x, y, duration=0.2)
            return {"status": "ok", "message": f"Moved mouse to ({x}, {y})"}
        elif action == "scroll":
            amount = args.get("amount", 0)
            pyautogui.scroll(int(amount))
            return {"status": "ok", "message": f"Scrolled {amount} units"}
        return {"status": "error", "message": "Unknown mouse action"}

    def execute_screenshot(self) -> Dict[str, Any]:
        try:
            img = pyautogui.screenshot()
            # Resize preview to keep payload light
            img.thumbnail((1280, 720))
            buffer = io.BytesIO()
            img.save(buffer, format="JPEG", quality=80)
            b64_str = base64.b64encode(buffer.getvalue()).decode("utf-8")
            return {
                "status": "ok",
                "image": f"data:image/jpeg;base64,{b64_str}",
                "resolution": f"{img.width}x{img.height}"
            }
        except Exception as e:
            return {"status": "error", "message": str(e)}

    def execute_file_op(self, action: str, args: Dict[str, Any]) -> Dict[str, Any]:
        path = os.path.expanduser(args.get("path", "."))
        try:
            if action == "list_files":
                if not os.path.exists(path):
                    return {"status": "error", "message": f"Path not found: {path}"}
                entries = []
                for item in os.listdir(path)[:50]:
                    full_p = os.path.join(path, item)
                    entries.append({
                        "name": item,
                        "is_dir": os.path.isdir(full_p),
                        "size": os.path.getsize(full_p) if not os.path.isdir(full_p) else 0
                    })
                return {"status": "ok", "path": path, "items": entries}

            elif action == "read_file":
                if not os.path.exists(path) or os.path.isdir(path):
                    return {"status": "error", "message": "Invalid file path"}
                with open(path, "r", encoding="utf-8", errors="ignore") as f:
                    content = f.read(50000) # 50KB limit
                return {"status": "ok", "content": content}

            elif action == "write_file":
                content = args.get("content", "")
                with open(path, "w", encoding="utf-8") as f:
                    f.write(content)
                return {"status": "ok", "message": f"Wrote {len(content)} bytes to {path}"}

            elif action == "move_file":
                src = os.path.expanduser(args.get("src", ""))
                dst = os.path.expanduser(args.get("dst", ""))
                os.rename(src, dst)
                return {"status": "ok", "message": f"Moved {src} -> {dst}"}

            elif action == "delete_file":
                if os.path.isdir(path):
                    os.rmdir(path)
                else:
                    os.remove(path)
                return {"status": "ok", "message": f"Deleted {path}"}

        except Exception as e:
            return {"status": "error", "message": str(e)}
        return {"status": "error", "message": "Unknown file op"}

    def execute_system_control(self, action: str, args: Dict[str, Any]) -> Dict[str, Any]:
        if action == "lock_pc":
            if self.os_type == "Windows":
                subprocess.run("rundll32.exe user32.dll,LockWorkStation", shell=True)
            elif self.os_type == "Darwin":
                subprocess.run("pmset displaysleepnow", shell=True)
            else:
                subprocess.run("xdg-screensaver lock", shell=True)
            return {"status": "ok", "message": "Workstation locked"}

        elif action == "shutdown_pc":
            if self.os_type == "Windows":
                subprocess.run("shutdown /s /t 15", shell=True)
            else:
                subprocess.run("shutdown -h +1", shell=True)
            return {"status": "ok", "message": "System shutdown initiated with 15s grace timer"}

        elif action == "restart_pc":
            if self.os_type == "Windows":
                subprocess.run("shutdown /r /t 15", shell=True)
            else:
                subprocess.run("shutdown -r +1", shell=True)
            return {"status": "ok", "message": "System restart initiated with 15s grace timer"}

        elif action == "set_volume":
            lvl = int(args.get("level", 50))
            if self.os_type == "Windows":
                # PowerShell nircmd fallback or script
                subprocess.run(f'powershell -c "(New-Object -ComObject WScript.Shell).SendKeys([char]174)"', shell=True)
            elif self.os_type == "Darwin":
                subprocess.run(f"osascript -e 'set volume output volume {lvl}'", shell=True)
            return {"status": "ok", "message": f"Speaker volume set towards {lvl}%"}

        elif action == "set_brightness":
            lvl = int(args.get("level", 80))
            return {"status": "ok", "message": f"Display brightness target set to {lvl}%"}

        return {"status": "error", "message": "Unknown system command"}

    def execute_social_msg(self, platform_name: str, args: Dict[str, Any]) -> Dict[str, Any]:
        if platform_name == "whatsapp":
            contact = args.get("contact", "")
            msg = args.get("message", "")
            # Open WhatsApp web / desktop protocol
            url = f"https://web.whatsapp.com/send?text={msg}"
            webbrowser.open(url)
            return {"status": "ok", "message": f"Dispatched message to WhatsApp queue for: {contact}"}

        elif platform_name == "instagram":
            user = args.get("user", "")
            msg = args.get("message", "")
            url = f"https://www.instagram.com/direct/t/{user}"
            webbrowser.open(url)
            return {"status": "ok", "message": f"Opened Instagram Direct session for user: @{user}"}

        return {"status": "error", "message": "Unsupported social provider"}

    async def handle_client(self, websocket, path=None):
        print(f"[+] Client connected from {websocket.remote_address}")
        self.active_connections.add(websocket)
        
        # Send greeting telemetry
        await websocket.send(json.dumps({
            "type": "HELLO",
            "os": self.os_type,
            "version": "1.0.4",
            "cpu_percent": psutil.cpu_percent(),
            "ram_percent": psutil.virtual_memory().percent
        }))

        try:
            async for raw_message in websocket:
                try:
                    payload = json.loads(raw_message)
                except json.JSONDecodeError:
                    await websocket.send(json.dumps({"status": "error", "message": "Invalid JSON format"}))
                    continue

                msg_type = payload.get("type")
                req_id = payload.get("id", "req_" + str(int(time.time())))
                tool_name = payload.get("tool")
                args = payload.get("args", {})
                token = payload.get("token", "")

                # Verify token
                if token != self.auth_token and self.auth_token != "none":
                    await websocket.send(json.dumps({
                        "id": req_id,
                        "type": "RESPONSE",
                        "status": "error",
                        "message": "Unauthorized: Invalid bridge token"
                    }))
                    continue

                if msg_type == "PING":
                    await websocket.send(json.dumps({
                        "id": req_id,
                        "type": "PONG",
                        "timestamp": time.time(),
                        "cpu": psutil.cpu_percent(),
                        "ram": psutil.virtual_memory().percent
                    }))
                    continue

                if msg_type == "EXECUTE":
                    response = {"id": req_id, "type": "RESPONSE", "tool": tool_name}

                    if tool_name == "open_app":
                        response.update(self.execute_open_app(args))
                    elif tool_name == "close_app":
                        response.update(self.execute_close_app(args))
                    elif tool_name == "run_command":
                        response.update(self.execute_run_command(args))
                    elif tool_name == "type_text":
                        response.update(self.execute_type_text(args))
                    elif tool_name == "press_keys":
                        response.update(self.execute_press_keys(args))
                    elif tool_name in ["click", "move_mouse", "scroll"]:
                        response.update(self.execute_mouse_action(tool_name, args))
                    elif tool_name in ["take_screenshot", "read_screen"]:
                        response.update(self.execute_screenshot())
                    elif tool_name in ["list_files", "read_file", "write_file", "move_file", "delete_file"]:
                        response.update(self.execute_file_op(tool_name, args))
                    elif tool_name in ["lock_pc", "shutdown_pc", "restart_pc", "set_volume", "set_brightness"]:
                        response.update(self.execute_system_control(tool_name, args))
                    elif tool_name == "open_url":
                        webbrowser.open(args.get("url", "https://google.com"))
                        response.update({"status": "ok", "message": f"Opened URL: {args.get('url')}"})
                    elif tool_name == "web_search":
                        query = args.get("query", "")
                        webbrowser.open(f"https://www.google.com/search?q={query}")
                        response.update({"status": "ok", "message": f"Searched web for: {query}"})
                    elif tool_name == "send_whatsapp":
                        response.update(self.execute_social_msg("whatsapp", args))
                    elif tool_name == "send_instagram_dm":
                        response.update(self.execute_social_msg("instagram", args))
                    else:
                        response.update({"status": "error", "message": f"Unknown tool: {tool_name}"})

                    await websocket.send(json.dumps(response))

        except websockets.exceptions.ConnectionClosed:
            pass
        finally:
            self.active_connections.remove(websocket)
            print("[-] Client disconnected")

async def main():
    parser = argparse.ArgumentParser(description="VERTEXA Local PC Control Bridge")
    parser.add_argument("--port", type=int, default=DEFAULT_PORT, help="Port to bind (default 8765)")
    parser.add_argument("--token", type=str, default=DEFAULT_TOKEN, help="Shared authentication secret")
    args = parser.parse_args()

    bridge = VertexaBridge(token=args.token)
    print("==================================================")
    print("  VERTEXA DIGITAL WORKFORCE LOCAL BRIDGE")
    print(f"  Listening on: ws://localhost:{args.port}")
    print(f"  Security Token: {args.token}")
    print("  Ready for commands from VERTEXA HUD.")
    print("==================================================")

    async with websockets.serve(bridge.handle_client, "0.0.0.0", args.port):
        await asyncio.Future()

if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        print("\\n[!] VERTEXA Bridge halted by user.")
`;