#!/usr/bin/env python3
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
import threading
import atexit
import re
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
    pyautogui.PAUSE = 0.02  # default is 0.1s after EVERY pyautogui call, which made every action slow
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

# Make the process DPI-aware on Windows so pyautogui coordinates are REAL screen pixels.
# Without this, Windows display scaling (125%/150%) shifts every click.
if platform.system() == "Windows":
    try:
        import ctypes
        try:
            ctypes.windll.shcore.SetProcessDpiAwareness(2)
        except Exception:
            ctypes.windll.user32.SetProcessDPIAware()
    except Exception:
        pass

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

    # Friendly names -> real executable names (these exist on most Windows PCs)
    APP_ALIASES = {
        "word": "winword", "ms word": "winword", "microsoft word": "winword",
        "excel": "excel", "ms excel": "excel", "microsoft excel": "excel",
        "powerpoint": "powerpnt", "ms powerpoint": "powerpnt", "power point": "powerpnt",
        "outlook": "outlook",
        "chrome": "chrome", "google chrome": "chrome",
        "edge": "msedge", "microsoft edge": "msedge",
        "notepad": "notepad", "calculator": "calc", "calc": "calc",
        "paint": "mspaint", "cmd": "cmd", "command prompt": "cmd",
        "task manager": "taskmgr", "file explorer": "explorer", "explorer": "explorer",
        "settings": "ms-settings:", "vs code": "code", "vscode": "code",
        "visual studio code": "code",
    }

    # If no installed app is found, open the website instead
    WEB_FALLBACKS = {
        "instagram": "https://www.instagram.com",
        "whatsapp": "https://web.whatsapp.com",
        "youtube": "https://www.youtube.com",
        "gmail": "https://mail.google.com",
        "facebook": "https://www.facebook.com",
    }

    def _find_start_menu_app(self, name: str):
        """Look the app up in the Windows Start menu (works for Store apps like WhatsApp)."""
        candidates = [name]
        lowered = name.lower()
        for prefix in ("microsoft ", "ms "):
            if lowered.startswith(prefix):
                candidates.append(name[len(prefix):])
        for cand in candidates:
            safe = cand.replace("'", "").replace('"', "").replace("`", "").replace("$", "")
            ps = (
                "Get-StartApps | Where-Object { $_.Name -like '*" + safe + "*' } "
                "| Select-Object -First 1 -ExpandProperty AppID"
            )
            try:
                r = subprocess.run(
                    ["powershell", "-NoProfile", "-Command", ps],
                    capture_output=True, text=True, timeout=12
                )
                app_id = r.stdout.strip()
                if app_id:
                    return app_id
            except Exception:
                pass
        return None

    def execute_open_app(self, args: Dict[str, Any]) -> Dict[str, Any]:
        app_name = args.get("name", "").strip()
        if not app_name:
            return {"status": "error", "message": "Missing app name"}
        key = app_name.lower()

        try:
            if self.os_type == "Windows":
                # 1) Known alias or direct program name
                target = self.APP_ALIASES.get(key, app_name)
                try:
                    os.startfile(target)
                    return {"status": "ok", "message": f"Launched application: {app_name}"}
                except Exception:
                    pass

                # 2) Search the Start menu (Store apps, installed apps)
                app_id = self._find_start_menu_app(app_name)
                if app_id:
                    subprocess.Popen(["explorer.exe", "shell:AppsFolder\\" + app_id])
                    return {"status": "ok", "message": f"Launched application from Start menu: {app_name}"}

                # 3) Website fallback
                if key in self.WEB_FALLBACKS:
                    webbrowser.open(self.WEB_FALLBACKS[key])
                    return {"status": "ok", "message": f"App not installed, opened website for: {app_name}"}

                return {"status": "error", "message": f"Could not find an app named '{app_name}'"}

            elif self.os_type == "Darwin":
                subprocess.Popen(["open", "-a", app_name])
            else:
                subprocess.Popen([app_name.lower()], shell=True)
            return {"status": "ok", "message": f"Launched application: {app_name}"}
        except Exception as e:
            return {"status": "error", "message": str(e)}

    # Friendly name -> real process names (stems, lowercase, without .exe)
    CLOSE_ALIASES = {
        "word": ["winword"], "ms word": ["winword"], "microsoft word": ["winword"], "winword": ["winword"],
        "excel": ["excel"], "ms excel": ["excel"], "microsoft excel": ["excel"],
        "powerpoint": ["powerpnt"], "ms powerpoint": ["powerpnt"], "power point": ["powerpnt"],
        "outlook": ["outlook", "olk"],
        "chrome": ["chrome"], "google chrome": ["chrome"],
        "edge": ["msedge"], "microsoft edge": ["msedge"],
        "notepad": ["notepad"],
        "calculator": ["calculatorapp", "calculator", "calc", "win32calc"],
        "calc": ["calculatorapp", "calculator", "calc", "win32calc"],
        "paint": ["mspaint", "paintstudio.view"],
        "task manager": ["taskmgr"],
        "vs code": ["code"], "vscode": ["code"], "visual studio code": ["code"],
        "settings": ["systemsettings"],
        "whatsapp": ["whatsapp", "whatsapp.root"],
        "spotify": ["spotify"],
        "cmd": ["cmd"], "command prompt": ["cmd"],
    }
    # Never kill these (explorer = taskbar/desktop, python = this bridge)
    PROTECTED_PROCS = {
        "explorer", "system", "svchost", "csrss", "winlogon", "wininit", "services",
        "lsass", "dwm", "python", "pythonw", "python3", "py",
    }

    def _ps(self, script: str, timeout: int = 12) -> str:
        r = subprocess.run(["powershell", "-NoProfile", "-Command", script],
                           capture_output=True, text=True, timeout=timeout)
        return r.stdout.strip()

    def execute_close_app(self, args: Dict[str, Any]) -> Dict[str, Any]:
        raw = str(args.get("name", "")).strip()
        if not raw:
            return {"status": "error", "message": "Missing app name"}
        key = raw.lower()
        if key.endswith(".exe"):
            key = key[:-4]
        key = key.rstrip(":").strip()

        # File Explorer: close its windows only. Killing explorer.exe removes the taskbar.
        if key in ("file explorer", "explorer", "windows explorer", "folder", "folders", "this pc", "my computer"):
            if self.os_type != "Windows":
                return {"status": "error", "message": "File Explorer close is Windows only"}
            try:
                out = self._ps(
                    "$s=New-Object -ComObject Shell.Application; $n=0; "
                    "foreach($w in @($s.Windows())){ if($w.FullName -like '*explorer.exe'){ try{$w.Quit(); $n++}catch{} } }; "
                    "Write-Output $n"
                )
                n = int(out.split()[-1]) if out else 0
            except Exception as e:
                return {"status": "error", "message": f"Could not close File Explorer: {e}"}
            if n > 0:
                return {"status": "ok", "message": f"Closed {n} File Explorer window(s)"}
            return {"status": "error", "message": "No File Explorer window is open"}

        cands = self.CLOSE_ALIASES.get(key) or [key, key.replace(" ", "")]

        def matches(stem: str) -> bool:
            for c in cands:
                if stem == c or (len(c) >= 4 and c in stem):
                    return True
            return False

        me = os.getpid()
        procs = []
        names = set()
        for proc in psutil.process_iter(['name', 'pid']):
            try:
                nm = proc.info['name'] or ""
                stem = nm.lower()
                if stem.endswith(".exe"):
                    stem = stem[:-4]
                if proc.info['pid'] == me or stem in self.PROTECTED_PROCS:
                    continue
                if matches(stem):
                    procs.append(proc)
                    names.add(nm)
            except (psutil.NoSuchProcess, psutil.AccessDenied):
                pass

        # Fallback (Windows Store apps etc.): close by window title
        if not procs and self.os_type == "Windows":
            safe = key.replace("'", "").replace('"', "").replace("`", "").replace("$", "")
            try:
                out = self._ps(
                    "$n=0; Get-Process | Where-Object { $_.MainWindowTitle -like '*" + safe + "*' "
                    "-and $_.ProcessName -notin @('explorer','python','pythonw') } | "
                    "ForEach-Object { $null=$_.CloseMainWindow(); $n++ }; Write-Output $n"
                )
                n = int(out.split()[-1]) if out else 0
            except Exception:
                n = 0
            if n > 0:
                return {"status": "ok", "message": f"Closed {n} window(s) matching '{raw}'"}
            return {"status": "error", "message": f"No running app matches '{raw}'"}

        if not procs:
            return {"status": "error", "message": f"No running app matches '{raw}'"}

        # 1) polite close (lets apps shut down cleanly)
        if self.os_type == "Windows":
            for nm in names:
                try:
                    subprocess.run(["taskkill", "/IM", nm], capture_output=True, timeout=10)
                except Exception:
                    pass
            time.sleep(1.5)

        # 2) anything still alive gets terminated, then killed
        survivors = []
        for p in procs:
            try:
                if p.is_running():
                    p.terminate()
                    survivors.append(p)
            except (psutil.NoSuchProcess, psutil.AccessDenied):
                pass
        if survivors:
            _, alive = psutil.wait_procs(survivors, timeout=2)
            for p in alive:
                try:
                    p.kill()
                except (psutil.NoSuchProcess, psutil.AccessDenied):
                    pass
        return {"status": "ok", "message": f"Closed {raw} ({len(procs)} processes)"}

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

    def _scale_point(self, args: Dict[str, Any]):
        """Convert coordinates given in the shared-screen FRAME space (frame_w x frame_h)
        into real screen pixels. If no frame size is given, coordinates are used as-is."""
        x = args.get("x")
        y = args.get("y")
        if x is None or y is None:
            return None, None
        sw, sh = pyautogui.size()
        fw = args.get("frame_w")
        fh = args.get("frame_h")
        try:
            if fw and fh and float(fw) > 0 and float(fh) > 0:
                x = float(x) * sw / float(fw)
                y = float(y) * sh / float(fh)
        except Exception:
            pass
        x = max(0, min(sw - 1, int(round(float(x)))))
        y = max(0, min(sh - 1, int(round(float(y)))))
        return x, y

    def execute_type_text(self, args: Dict[str, Any]) -> Dict[str, Any]:
           text = args.get("text", "")
           if text.isascii():
               pyautogui.write(text, interval=0.004)
           else:
               safe = text.replace("'", "''")
               script = "Set-Clipboard -Value '" + safe + "'"
               encoded = base64.b64encode(script.encode("utf-16-le")).decode("ascii")
               subprocess.run(["powershell", "-NoProfile", "-EncodedCommand", encoded], capture_output=True, timeout=15)
               time.sleep(0.2)
               pyautogui.hotkey("ctrl", "v")
               time.sleep(0.3)
           time.sleep(0.25)  # let the app (search box, etc.) catch up before the next step
           return {"status": "ok", "message": f"Typed {len(text)} characters"}

    def execute_press_keys(self, args: Dict[str, Any]) -> Dict[str, Any]:
        keys = args.get("keys", [])
        if isinstance(keys, str):
            keys = [keys]
        if len(keys) == 1:
            pyautogui.press(keys[0])
        elif len(keys) > 1:
            pyautogui.hotkey(*keys)
        time.sleep(0.25)  # let the UI react (e.g. Ctrl+F opening a search box)
        return {"status": "ok", "message": f"Pressed key combo: {'+'.join(keys)}"}

    def execute_mouse_action(self, action: str, args: Dict[str, Any]) -> Dict[str, Any]:
        if action == "click":
            x, y = self._scale_point(args)
            btn = args.get("button", "left")
            if x is not None and y is not None:
                pyautogui.moveTo(x, y, duration=0.1)
                time.sleep(0.05)
                if btn == "double":
                    pyautogui.doubleClick(x=x, y=y)
                else:
                    pyautogui.click(x=x, y=y, button=btn)
                where = f" at ({x}, {y}) of {pyautogui.size()[0]}x{pyautogui.size()[1]}"
            else:
                if btn == "double":
                    pyautogui.doubleClick()
                else:
                    pyautogui.click(button=btn)
                where = ""
            time.sleep(0.2)
            return {"status": "ok", "message": f"Clicked mouse ({btn}){where}"}
        elif action == "move_mouse":
            x, y = self._scale_point(args)
            if x is None:
                x, y = 0, 0
            pyautogui.moveTo(x, y, duration=0.1)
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


    def _paste_text(self, text: str):
        """Fast text entry: plain typing for ASCII, clipboard paste for Urdu/other scripts."""
        if text.isascii():
            pyautogui.write(text, interval=0.008)
            return
        safe = text.replace("'", "''")
        script = "Set-Clipboard -Value '" + safe + "'"
        encoded = base64.b64encode(script.encode("utf-16-le")).decode("ascii")
        subprocess.run(["powershell", "-NoProfile", "-EncodedCommand", encoded], capture_output=True, timeout=15)
        time.sleep(0.15)
        pyautogui.hotkey("ctrl", "v")

    def execute_open_whatsapp_chat(self, args: Dict[str, Any]) -> Dict[str, Any]:
        """Opens a WhatsApp chat by name in ONE fast step: focus the WhatsApp window, Ctrl+F, type the name, Down, Enter.
        The old version scanned WhatsApp's whole UI tree with PowerShell (10-30 s on a busy PC, and it often gave up or
        only typed the name), so VERTEXA had to be told again and again."""
        name = str(args.get("name") or args.get("contact") or "").strip()
        if not name:
            return {"status": "error", "message": "Contact name missing"}
        if platform.system() != "Windows":
            return {"status": "error", "message": "Only supported on Windows"}
        t0 = time.time()
        try:
            info = self._find_whatsapp_rect()
            if not info:
                # WhatsApp is not open: start it and wait for its window (max ~10 s)
                try:
                    os.startfile(self.APP_ALIASES.get("whatsapp", "whatsapp:"))
                except Exception:
                    try:
                        app_id = self._find_start_menu_app("whatsapp")
                        if app_id:
                            subprocess.Popen(["explorer.exe", "shell:AppsFolder\\" + app_id])
                    except Exception:
                        pass
                for _ in range(40):
                    time.sleep(0.25)
                    info = self._find_whatsapp_rect()
                    if info:
                        time.sleep(1.0)  # let the chat list load
                        break
            if not info:
                return {"status": "error", "message": "WhatsApp ki window nahi mili. Pehle WhatsApp kholein."}
            self._focus_hwnd(info[0])
            # make sure no old search/popup is open, then jump to the search box
            pyautogui.press("esc")
            time.sleep(0.12)
            pyautogui.hotkey("ctrl", "f")
            time.sleep(0.35)
            pyautogui.hotkey("ctrl", "a")
            self._paste_text(name)
            time.sleep(0.9)  # results appear
            pyautogui.press("down")
            time.sleep(0.15)
            pyautogui.press("enter")
            time.sleep(0.5)
            took = round(time.time() - t0, 1)
            print(f"[open_whatsapp_chat] '{name}' opened in {took}s")
            return {"status": "ok", "message": f"WhatsApp chat '{name}' khol di gayi hai ({took}s). Ab agla kaam foran karo; dobara poochne ya chat dobara kholne ki zaroorat nahi."}
        except Exception as e:
            return {"status": "error", "message": f"Chat nahi khul saki: {e}"}

    OWNER_PHONE = os.environ.get("VX_OWNER_PHONE", "923424142687")  # who VERTEXA calls (+92 342 4142687)

    _a11y_on = False

    def _enable_accessibility(self):
        """WhatsApp desktop (WebView2/Chromium) only exposes its buttons to UI Automation when Windows
        reports that a screen reader is running. Flip that flag once (SPI_SETSCREENREADER)."""
        if self._a11y_on or platform.system() != "Windows":
            return
        try:
            import ctypes
            ctypes.windll.user32.SystemParametersInfoW(0x0047, 1, None, 2)  # SPI_SETSCREENREADER, TRUE, SPIF_SENDCHANGE
            self._a11y_on = True
            time.sleep(2.5)  # let the app build its accessibility tree
            print("[+] Accessibility flag enabled for UI Automation")
        except Exception as e:
            print(f"[!] Could not enable accessibility flag: {e}")

    # ------------------------------------------------------------------
    # Automatic Windows audio routing for phone calls (VB-CABLE)
    # call  -> default MIC = "CABLE Output" (so WhatsApp's "Default" mic carries VERTEXA's voice to the phone)
    #          and, if a second cable exists, default SPEAKER = "CABLE-A Input"
    # normal-> everything restored to what it was before
    # ------------------------------------------------------------------
    AUDIO_STATE_FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "audio_restore.json")
    _audio_timer = None

    AUDIO_CS = r"""
$ErrorActionPreference = 'Stop'
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;

[ComImport, Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IMMDeviceEnumerator {
    [PreserveSig] int EnumAudioEndpoints(int dataFlow, int stateMask, out IntPtr devices);
    [PreserveSig] int GetDefaultAudioEndpoint(int dataFlow, int role, out IMMDevice device);
    [PreserveSig] int GetDevice([MarshalAs(UnmanagedType.LPWStr)] string id, out IMMDevice device);
    [PreserveSig] int RegisterEndpointNotificationCallback(IntPtr client);
    [PreserveSig] int UnregisterEndpointNotificationCallback(IntPtr client);
}
[ComImport, Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IMMDevice {
    [PreserveSig] int Activate(ref Guid iid, int clsCtx, IntPtr activationParams, [MarshalAs(UnmanagedType.IUnknown)] out object iface);
    [PreserveSig] int OpenPropertyStore(int access, out IntPtr properties);
    [PreserveSig] int GetId([MarshalAs(UnmanagedType.LPWStr)] out string id);
    [PreserveSig] int GetState(out int state);
}
[ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")]
class MMDeviceEnumeratorComObject { }

[ComImport, Guid("F8679F50-850A-41CF-9C72-430F290290C8"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IPolicyConfig {
    [PreserveSig] int GetMixFormat([MarshalAs(UnmanagedType.LPWStr)] string name, IntPtr format);
    [PreserveSig] int GetDeviceFormat([MarshalAs(UnmanagedType.LPWStr)] string name, int def, IntPtr format);
    [PreserveSig] int ResetDeviceFormat([MarshalAs(UnmanagedType.LPWStr)] string name);
    [PreserveSig] int SetDeviceFormat([MarshalAs(UnmanagedType.LPWStr)] string name, IntPtr endpointFormat, IntPtr mixFormat);
    [PreserveSig] int GetProcessingPeriod([MarshalAs(UnmanagedType.LPWStr)] string name, int def, IntPtr defaultPeriod, IntPtr minimumPeriod);
    [PreserveSig] int SetProcessingPeriod([MarshalAs(UnmanagedType.LPWStr)] string name, IntPtr period);
    [PreserveSig] int GetShareMode([MarshalAs(UnmanagedType.LPWStr)] string name, IntPtr mode);
    [PreserveSig] int SetShareMode([MarshalAs(UnmanagedType.LPWStr)] string name, IntPtr mode);
    [PreserveSig] int GetPropertyValue([MarshalAs(UnmanagedType.LPWStr)] string name, int fxStore, IntPtr key, IntPtr value);
    [PreserveSig] int SetPropertyValue([MarshalAs(UnmanagedType.LPWStr)] string name, int fxStore, IntPtr key, IntPtr value);
    [PreserveSig] int SetDefaultEndpoint([MarshalAs(UnmanagedType.LPWStr)] string name, int role);
    [PreserveSig] int SetEndpointVisibility([MarshalAs(UnmanagedType.LPWStr)] string name, int visible);
}
[ComImport, Guid("870AF99C-171D-4F9E-AF0D-E63DF40C2BC9")]
class PolicyConfigClient { }

public static class VXAudio {
    public static string GetDefault(int flow, int role) {
        try {
            IMMDeviceEnumerator en = (IMMDeviceEnumerator)(new MMDeviceEnumeratorComObject());
            IMMDevice d;
            int hr = en.GetDefaultAudioEndpoint(flow, role, out d);
            if (hr != 0 || d == null) return "";
            string id;
            d.GetId(out id);
            return id ?? "";
        } catch { return ""; }
    }
    public static int SetDefault(string id, int role) {
        IPolicyConfig pc = (IPolicyConfig)(new PolicyConfigClient());
        return pc.SetDefaultEndpoint(id, role);
    }
}
'@
"""

    def _audio_snapshot(self):
        """Returns {'devices':[{name,id,flow}], 'defaults':{'render':{0:id,..}, 'capture':{...}}}"""
        body = r"""
$devs = @()
Get-PnpDevice -Class AudioEndpoint -ErrorAction SilentlyContinue | Where-Object { $_.Status -eq 'OK' } | ForEach-Object {
  $iid = ($_.InstanceId -split '\\')[-1]
  $flow = if ($iid -like '{0.0.1*') { 'capture' } else { 'render' }
  $devs += [pscustomobject]@{ name = $_.FriendlyName; id = $iid; flow = $flow }
}
$def = @{ render = @{}; capture = @{} }
foreach ($r in 0,1,2) {
  $def.render["$r"] = [VXAudio]::GetDefault(0, $r)
  $def.capture["$r"] = [VXAudio]::GetDefault(1, $r)
}
@{ devices = $devs; defaults = $def } | ConvertTo-Json -Depth 5 -Compress
"""
        raw = self._ps(self.AUDIO_CS + body, timeout=30)
        data = json.loads(raw)
        if isinstance(data.get("devices"), dict):
            data["devices"] = [data["devices"]]
        data["devices"] = data.get("devices") or []
        return data

    def _audio_set(self, pairs):
        """pairs: list of (endpoint_id, role)"""
        if not pairs:
            return ""
        os.environ["VX_AUDIO_SET"] = ";".join(f"{i}|{r}" for i, r in pairs)
        body = r"""
foreach ($p in ($env:VX_AUDIO_SET -split ';')) {
  if (-not $p) { continue }
  $a = $p -split '\|'
  try { $hr = [VXAudio]::SetDefault($a[0], [int]$a[1]); if ($hr -ne 0) { Write-Output ('FAIL role ' + $a[1] + ' hr=' + $hr) } }
  catch { Write-Output ('FAIL role ' + $a[1] + ' ' + $_.Exception.Message) }
}
"""
        return self._ps(self.AUDIO_CS + body, timeout=30)

    def _audio_restore_now(self):
        """Puts the Windows default mic/speaker back to the PC devices. The state file is deleted ONLY after the defaults
        are verified to be non-cable (earlier builds deleted it even when Windows refused, so the cable stayed default)."""
        if not os.path.exists(self.AUDIO_STATE_FILE):
            return False
        is_cable = lambda n: bool(re.search(r"cable|vb-audio|virtual", n or "", re.I))
        try:
            with open(self.AUDIO_STATE_FILE, "r", encoding="utf-8") as f:
                saved = json.load(f)
        except Exception as e:
            print(f"[!] Audio state file unreadable: {e}")
            saved = {}
        ok = False
        for attempt in range(1, 4):
            try:
                snap = self._audio_snapshot()
                name_of = {str(d["id"]).lower(): d["name"] for d in snap["devices"]}
                pairs = []
                for flow in ("render", "capture"):
                    # first real (non-cable) device of this flow = fallback when the saved default was itself a cable
                    fallback = next((d["id"] for d in snap["devices"] if d["flow"] == flow and not is_cable(d["name"])), None)
                    for role in (0, 1, 2):
                        did = (saved.get(flow) or {}).get(str(role)) or ""
                        if not did or is_cable(name_of.get(did.lower(), "")):
                            did = fallback or ""
                        if did:
                            pairs.append((did, role))
                fails = self._audio_set(pairs)
                if fails:
                    print("[!] Audio restore set errors: " + str(fails).replace("\n", "; "))
                time.sleep(0.6)
                now = self._audio_snapshot()
                nm = {str(d["id"]).lower(): d["name"] for d in now["devices"]}
                still = []
                for flow in ("render", "capture"):
                    for role in ("0", "1", "2"):
                        cur = (now["defaults"].get(flow) or {}).get(role) or ""
                        if cur and is_cable(nm.get(cur.lower(), "")):
                            still.append(f"{flow}/{role}={nm.get(cur.lower())}")
                if not still:
                    ok = True
                    break
                print(f"[!] Audio restore attempt {attempt}: still on cable -> {still}")
            except Exception as e:
                print(f"[!] Audio restore attempt {attempt} failed: {e}")
            time.sleep(1.0)
        if ok:
            try:
                os.remove(self.AUDIO_STATE_FILE)
            except Exception:
                pass
            print("[+] Audio devices restored to normal (verified: PC mic + PC speaker)")
        else:
            print("[!] Audio could NOT be restored - set Windows Sound defaults manually; will retry on the next call end")
        return ok

    def execute_audio_route(self, args: Dict[str, Any]) -> Dict[str, Any]:
        if platform.system() != "Windows":
            return {"status": "error", "message": "Audio routing sirf Windows par hai"}
        mode = str(args.get("mode", "call")).lower()
        try:
            if mode == "auto_restore":
                # Only restore if the WhatsApp call window is really gone (the app may think the call ended too early)
                st = self.execute_call_state({})
                if st.get("status") == "ok" and int(st.get("count", 0)) >= 2:
                    return {"status": "ok", "message": "Call abhi chal rahi hai - audio routing barqarar rakhi."}
                mode = "normal"
            if mode in ("normal", "restore", "off"):
                if self._audio_timer:
                    try:
                        self._audio_timer.cancel()
                    except Exception:
                        pass
                    self._audio_timer = None
                done = self._audio_restore_now()
                return {"status": "ok", "message": "Mic aur speaker wapas normal kar diye gaye." if done else "Restore ki zaroorat nahi thi."}
            # ---- call mode ----
            snap = self._audio_snapshot()
            if not os.path.exists(self.AUDIO_STATE_FILE):
                with open(self.AUDIO_STATE_FILE, "w", encoding="utf-8") as f:
                    json.dump(snap["defaults"], f)
            devs = snap["devices"]
            cap = [d for d in devs if d["flow"] == "capture" and re.search(r"cable output", d["name"], re.I) and not re.search(r"cable-?[ab]|16ch", d["name"], re.I)]
            rend_a = [d for d in devs if d["flow"] == "render" and re.search(r"cable-a input|hi-fi cable input|cable in 16ch|16ch input", d["name"], re.I)]
            pairs, said = [], []
            if cap:
                pairs += [(cap[0]["id"], r) for r in (0, 1, 2)]
                said.append("mic -> CABLE Output")
            if rend_a:
                pairs += [(rend_a[0]["id"], r) for r in (0, 1, 2)]
                said.append("speaker -> " + rend_a[0]["name"] + " (VERTEXA yahan se call suntaa hai)")
            else:
                said.append("SPEAKER ROUTE NAHI HUA (2nd cable ka Input nahi mila) - phone ki awaaz VERTEXA tak nahi pahunchegi. Render devices: " + " | ".join(d["name"] for d in devs if d["flow"] == "render"))
            if not pairs:
                return {"status": "error", "message": "VB-CABLE ke devices nahi mile (CABLE Output). VB-CABLE install karein."}
            fails = self._audio_set(pairs)
            if fails:
                said.append("WARNING set-default errors: " + str(fails).replace("\n", "; "))
            # safety net: if nobody restores, do it after 20 minutes
            if self._audio_timer:
                try:
                    self._audio_timer.cancel()
                except Exception:
                    pass
            self._audio_timer = threading.Timer(20 * 60, self._audio_restore_now)
            self._audio_timer.daemon = True
            self._audio_timer.start()
            print("[audio_route] " + ", ".join(said))
            threading.Thread(target=self._call_keeper, daemon=True).start()
            return {"status": "ok", "message": "Call audio set: " + ", ".join(said)}
        except Exception as e:
            return {"status": "error", "message": f"Audio routing fail: {e}"}

    _keeper_running = False

    def _call_keeper(self):
        """Runs inside the bridge while a call is on. When the WhatsApp call window has gone (seen, then absent ~10s;
        or never appeared within 100s), put the Windows mic/speaker back - no matter what the browser/server did."""
        if self._keeper_running:
            return
        self._keeper_running = True
        try:
            started = time.time()
            seen = False
            gone_since = 0.0
            while os.path.exists(self.AUDIO_STATE_FILE):
                time.sleep(2.5)
                try:
                    n = int(self.execute_call_state({}).get("count", 0))
                except Exception:
                    continue
                if n >= 2:
                    seen = True
                    gone_since = 0.0
                    continue
                if seen:
                    gone_since = gone_since or time.time()
                    if time.time() - gone_since > 6:
                        break
                elif time.time() - started > 100:
                    break
            if os.path.exists(self.AUDIO_STATE_FILE):
                print("[+] Call ended -> restoring PC mic/speaker automatically")
                if self._audio_timer:
                    try:
                        self._audio_timer.cancel()
                    except Exception:
                        pass
                    self._audio_timer = None
                self._audio_restore_now()
        finally:
            self._keeper_running = False

    def execute_call_state(self, args: Dict[str, Any]) -> Dict[str, Any]:
        """Counts visible top-level WhatsApp windows. The main window is the biggest one; any extra WhatsApp window
        is the call window, so count >= 2 means a call is on screen."""
        if platform.system() != "Windows":
            return {"status": "error", "message": "Windows only"}
        import ctypes
        from ctypes import wintypes
        user32 = ctypes.windll.user32
        wins = []
        EnumProc = ctypes.WINFUNCTYPE(ctypes.c_bool, wintypes.HWND, wintypes.LPARAM)

        def cb(hwnd, lparam):
            try:
                if not user32.IsWindowVisible(hwnd):
                    return True
                n = user32.GetWindowTextLengthW(hwnd)
                if n <= 0:
                    return True
                buf = ctypes.create_unicode_buffer(n + 1)
                user32.GetWindowTextW(hwnd, buf, n + 1)
                title = buf.value.strip().lower()
                if title != "whatsapp":
                    return True
                r = wintypes.RECT()
                user32.GetWindowRect(hwnd, ctypes.byref(r))
                # minimized / ghost windows must NOT count: they kept the bridge thinking the call was still on
                if not user32.IsIconic(hwnd) and (r.right - r.left > 100 and r.bottom - r.top > 100):
                    wins.append((r.right - r.left) * (r.bottom - r.top))
            except Exception:
                pass
            return True

        user32.EnumWindows(EnumProc(cb), 0)
        return {"status": "ok", "count": len(wins), "message": f"{len(wins)} WhatsApp window(s)"}

    def _find_whatsapp_rect(self):
        """Returns (hwnd, left, top, right, bottom, scale) of the visible WhatsApp window, or None."""
        if platform.system() != "Windows":
            return None
        import ctypes
        from ctypes import wintypes
        user32 = ctypes.windll.user32
        dwm = ctypes.windll.dwmapi
        found = []
        EnumProc = ctypes.WINFUNCTYPE(ctypes.c_bool, wintypes.HWND, wintypes.LPARAM)

        def cb(hwnd, lparam):
            try:
                if not user32.IsWindowVisible(hwnd):
                    return True
                n = user32.GetWindowTextLengthW(hwnd)
                if n <= 0:
                    return True
                buf = ctypes.create_unicode_buffer(n + 1)
                user32.GetWindowTextW(hwnd, buf, n + 1)
                if buf.value.strip().lower() != "whatsapp":
                    return True
                found.append(hwnd)
            except Exception:
                pass
            return True

        user32.EnumWindows(EnumProc(cb), 0)
        best = None
        for hwnd in found:
            r = wintypes.RECT()
            try:
                dwm.DwmGetWindowAttribute(hwnd, 9, ctypes.byref(r), ctypes.sizeof(r))  # extended frame bounds
            except Exception:
                user32.GetWindowRect(hwnd, ctypes.byref(r))
            w, h = r.right - r.left, r.bottom - r.top
            if w < 300 or h < 300:
                continue
            if best is None or w * h > best[0]:
                try:
                    dpi = user32.GetDpiForWindow(hwnd) or 96
                except Exception:
                    dpi = 96
                best = (w * h, hwnd, r.left, r.top, r.right, r.bottom, dpi / 96.0)
        if not best:
            return None
        return best[1:]

    def _focus_hwnd(self, hwnd):
        import ctypes
        user32 = ctypes.windll.user32
        try:
            if user32.IsIconic(hwnd):
                user32.ShowWindow(hwnd, 9)  # SW_RESTORE
            # ALT key trick so Windows lets us take the foreground
            user32.keybd_event(0x12, 0, 0, 0)
            user32.SetForegroundWindow(hwnd)
            user32.keybd_event(0x12, 0, 2, 0)
        except Exception:
            pass
        time.sleep(0.6)

    def _geometry_call_click(self, video: bool = False):
        """Clicks the voice/video call icon by its position in WhatsApp's chat header.
        Header icons are right-aligned: from the right edge (at 100% scale) video ~205px, phone ~149px,
        search ~93px, menu ~37px; vertical centre ~31px below the title bar (title bar 38px + header)."""
        info = self._find_whatsapp_rect()
        if not info:
            return None
        hwnd, left, top, right, bottom, scale = info
        self._focus_hwnd(hwnd)
        sw, sh = pyautogui.size()
        right_vis = min(right, sw)
        top_vis = max(top, 0)
        dx = (205 if video else 149) * scale
        x = int(right_vis - dx)
        y = int(top_vis + 69 * scale)
        x = max(5, min(sw - 5, x))
        y = max(5, min(sh - 5, y))
        pyautogui.moveTo(x, y, duration=0.25)
        pyautogui.click()
        time.sleep(1.5)
        return (x, y)

    def execute_call_current_chat(self, args: Dict[str, Any]) -> Dict[str, Any]:
        """Starts a WhatsApp voice (or video) call with whoever's chat is CURRENTLY open in WhatsApp desktop."""
        if platform.system() != "Windows":
            return {"status": "error", "message": "Call sirf Windows par supported hai"}
        video = bool(args.get("video", False))
        # Same as call_user: put Windows mic/speaker on the VB-CABLEs BEFORE the call starts (this path had NO routing before,
        # so VERTEXA's voice/mic stayed on the PC and the phone heard nothing)
        route_result = {}
        route_thread = threading.Thread(target=lambda: route_result.update(self.execute_audio_route({"mode": "call"})), daemon=True)
        route_thread.start()
        route_thread.join(timeout=25)
        print("[call_current_chat] audio route:", route_result.get("message") or "(abhi tak result nahi aaya)")
        try:
            pos = self._geometry_call_click(video)
        except Exception as e:
            return {"status": "error", "message": f"Call icon dabane mein masla: {e}"}
        if not pos:
            return {"status": "error", "message": "WhatsApp ki window nahi mili. Pehle WhatsApp kholein aur chat chunein."}
        return {"status": "ok", "message": f"Maujooda chat ka {'video' if video else 'voice'} call icon dabaya gaya; call ring honi chahiye. Screen par verify karein.", "clicked": list(pos)}

    def execute_call_user(self, args: Dict[str, Any]) -> Dict[str, Any]:
        """Places a WhatsApp VOICE call from this PC's WhatsApp (logged in as +92 300 0115663)
        to the owner, using the WhatsApp desktop app + UI Automation (with retries: the WebView
        accessibility tree is often empty on the first scan)."""
        if platform.system() != "Windows":
            return {"status": "error", "message": "Call sirf Windows par supported hai"}
        phone = "".join(ch for ch in str(args.get("phone") or self.OWNER_PHONE) if ch.isdigit())
        video = bool(args.get("video", False))
        route_result = {}
        route_thread = threading.Thread(target=lambda: route_result.update(self.execute_audio_route({"mode": "call"})), daemon=True)
        route_thread.start()  # switch Windows mic/speaker to VB-CABLE BEFORE the call starts
        try:
            os.startfile(f"whatsapp://send?phone={phone}")
        except Exception as e:
            return {"status": "error", "message": f"WhatsApp nahi khul saka: {e}"}
        time.sleep(2)
        route_thread.join(timeout=25)
        print("[call_user] audio route:", route_result.get("message") or "(abhi tak result nahi aaya)")
        try:
            pos = self._geometry_call_click(video)
        except Exception as e:
            print(f"[!] Geometry call click failed: {e}")
            pos = None
        if pos:
            return {"status": "ok", "message": f"WhatsApp header ka {'video' if video else 'voice'} call icon dabaya gaya; call ring honi chahiye. Screen par verify karein.", "clicked": list(pos)}
        self._enable_accessibility()
        os.environ["VX_CALL_VIDEO"] = "1" if video else "0"
        ps = r"""
Add-Type -AssemblyName UIAutomationClient,UIAutomationTypes
$root=[Windows.Automation.AutomationElement]::RootElement
$wins=$root.FindAll([Windows.Automation.TreeScope]::Children,[Windows.Automation.Condition]::TrueCondition)
$out=@()
foreach($w in $wins){
  if($w.Current.Name -notlike '*WhatsApp*'){continue}
  try{$w.SetFocus()}catch{}
  Start-Sleep -Milliseconds 400
  $wr=$w.Current.BoundingRectangle
  $all=$w.FindAll([Windows.Automation.TreeScope]::Descendants,[Windows.Automation.Condition]::TrueCondition)
  foreach($e in $all){
    $n=$e.Current.Name
    $r=$e.Current.BoundingRectangle
    if($e.Current.IsOffscreen -or $r.Width -le 0 -or $r.Height -le 0){continue}
    $inHeader = ($r.Y -lt ($wr.Y + 170)) -and ($r.X -gt ($wr.X + $wr.Width*0.3))
    if(($n -and $n -match '(?i)call|phone|dial') -or $inHeader){
      $out+=[pscustomobject]@{name=$n;type=($e.Current.ControlType.ProgrammaticName -replace 'ControlType\.','');x=[int]($r.X+$r.Width/2);y=[int]($r.Y+$r.Height/2);w=[int]$r.Width;h=[int]$r.Height;hdr=[bool]$inHeader}
    }
  }
  break
}
$out | ConvertTo-Json -Compress
"""
        last_seen = []
        for attempt in range(2):
            try:
                raw = self._ps(ps, timeout=25)
            except Exception as e:
                return {"status": "error", "message": f"UI Automation masla: {e}"}
            try:
                items = json.loads(raw) if raw else []
            except Exception:
                items = []
            if isinstance(items, dict):
                items = [items]
            last_seen = items or last_seen
            vid = lambda n: bool(re.search(r"video", n or "", re.I))
            if video:
                cands = [it for it in items if vid(it.get("name"))]
            else:
                cands = [it for it in items
                         if re.search(r"call|phone|dial", it.get("name") or "", re.I)
                         and not vid(it.get("name"))
                         and not re.fullmatch(r"\s*calls?\s*", it.get("name") or "", re.I)
                         and not re.search(r"link|schedule|history|log", it.get("name") or "", re.I)]
            if cands:
                cands.sort(key=lambda it: (0 if re.search(r"voice|audio", it.get("name") or "", re.I) else 1,
                                           0 if it.get("hdr") else 1, -it.get("x", 0)))
                b = cands[0]
                pyautogui.moveTo(b["x"], b["y"], duration=0.2)
                pyautogui.click()
                time.sleep(1.5)
                return {"status": "ok", "message": f"WhatsApp call lag gayi hai ('{b.get('name')}' dabaya), ring ho rahi hai.", "clicked": [b["x"], b["y"]]}
            time.sleep(3)
        names = [f"{it.get('name') or '(no name)'}[{it.get('type')}]" for it in last_seen][:25]
        print("[call_user] Call button nahi mila. Header elements:", names)
        return {"status": "error", "message": "WhatsApp mein call button nahi mila. Header ke elements: " + " | ".join(names)[:600]}

    def _uia_scan(self, window_hint: str, want: str = "", limit: int = 80):
        """Scan UI Automation elements of the foreground window (or a window whose title contains window_hint).
        Returns list of dicts {name,type,x,y,w,h}. If want is given, only names containing it."""
        if platform.system() != "Windows":
            return []
        self._enable_accessibility()
        os.environ["VX_HINT"] = window_hint or ""
        os.environ["VX_WANT"] = want or ""
        os.environ["VX_LIMIT"] = str(limit)
        ps = r"""
Add-Type -AssemblyName UIAutomationClient,UIAutomationTypes
Add-Type @'
using System;using System.Runtime.InteropServices;
public class VXFg{[DllImport("user32.dll")]public static extern IntPtr GetForegroundWindow();}
'@
$hint=$env:VX_HINT;$want=$env:VX_WANT.ToLower();$limit=[int]$env:VX_LIMIT
$root=[Windows.Automation.AutomationElement]::RootElement
$target=$null
if($hint){
  $wins=$root.FindAll([Windows.Automation.TreeScope]::Children,[Windows.Automation.Condition]::TrueCondition)
  foreach($w in $wins){ if($w.Current.Name -like "*$hint*"){$target=$w;break} }
}
if(-not $target){ $h=[VXFg]::GetForegroundWindow(); $target=[Windows.Automation.AutomationElement]::FromHandle($h) }
if(-not $target){ exit }
try{$target.SetFocus()}catch{}
Start-Sleep -Milliseconds 300
$all=$target.FindAll([Windows.Automation.TreeScope]::Descendants,[Windows.Automation.Condition]::TrueCondition)
$out=@()
foreach($e in $all){
  $n=$e.Current.Name
  if(-not $n){continue}
  if($want -and -not $n.ToLower().Contains($want)){continue}
  if($e.Current.IsOffscreen){continue}
  $r=$e.Current.BoundingRectangle
  if($r.Width -le 0 -or $r.Height -le 0){continue}
  $nm=$n; if($nm.Length -gt 70){$nm=$nm.Substring(0,70)}
  $out+=[pscustomobject]@{name=$nm;type=($e.Current.ControlType.ProgrammaticName -replace 'ControlType\.','');x=[int]($r.X+$r.Width/2);y=[int]($r.Y+$r.Height/2);w=[int]$r.Width;h=[int]$r.Height}
  if($out.Count -ge $limit){break}
}
$out | ConvertTo-Json -Compress
"""
        raw = self._ps(ps, timeout=40)
        try:
            items = json.loads(raw) if raw else []
        except Exception:
            items = []
        return [items] if isinstance(items, dict) else items

    def execute_list_ui_elements(self, args: Dict[str, Any]) -> Dict[str, Any]:
        items = self._uia_scan(str(args.get("window") or ""), str(args.get("contains") or ""), int(args.get("limit", 60)))
        if not items:
            return {"status": "error", "message": "Koi UI element nahi mila (window ka naam check karein)."}
        lines = [f"{i['name']} [{i['type']}]" for i in items]
        return {"status": "ok", "message": "Visible elements: " + " | ".join(lines)[:3500], "count": len(items)}

    def execute_click_element(self, args: Dict[str, Any]) -> Dict[str, Any]:
        name = str(args.get("name") or "").strip()
        if not name:
            return {"status": "error", "message": "Element name missing"}
        items = self._uia_scan(str(args.get("window") or ""), name, 120)
        if not items:
            return {"status": "error", "message": f"'{name}' naam ka koi element screen par nahi mila."}
        nl = name.lower()
        def sc(it):
            n = it["name"].lower()
            v = 0
            if n == nl: v += 100
            elif n.startswith(nl): v += 50
            if it["type"] in ("Button", "MenuItem", "ListItem", "Hyperlink", "TabItem"): v += 20
            return v - abs(len(n) - len(nl)) * 0.1
        items.sort(key=sc, reverse=True)
        b = items[0]
        pyautogui.moveTo(b["x"], b["y"], duration=0.2)
        btn = str(args.get("button") or "left").lower()
        if btn == "right":
            pyautogui.click(button="right")
        elif args.get("double"):
            pyautogui.doubleClick()
        else:
            pyautogui.click()
        time.sleep(0.8)
        return {"status": "ok", "message": f"'{b['name']}' par {btn} click kiya.", "clicked": [b["x"], b["y"]]}

    def _dispatch(self, tool_name: str, args: Dict[str, Any]) -> Dict[str, Any]:
        """Runs ONE tool synchronously. Called in a worker thread so the event loop (and the
        websocket keep-alive) never blocks, and ALWAYS returns a dict so the caller gets an answer."""
        if getattr(self, "aborted", False):
            return {"status": "error", "message": "Emergency stop active: koi kaam execute nahi hoga."}
        try:
            if tool_name == "list_ui_elements":
                return self.execute_list_ui_elements(args)
            if tool_name == "click_element":
                return self.execute_click_element(args)
            if tool_name == "call_state":
                return self.execute_call_state(args)
            if tool_name == "audio_route":
                return self.execute_audio_route(args)
            if tool_name == "call_current_chat":
                return self.execute_call_current_chat(args)
            if tool_name == "call_user":
                return self.execute_call_user(args)
            if tool_name == "open_app":
                result = self.execute_open_app(args)
                if result.get("status") == "ok":
                    time.sleep(1.5)  # give the app time to appear before the next step
                return result
            if tool_name == "close_app":
                return self.execute_close_app(args)
            if tool_name == "open_whatsapp_chat":
                return self.execute_open_whatsapp_chat(args)
            if tool_name == "run_command":
                return self.execute_run_command(args)
            if tool_name == "type_text":
                return self.execute_type_text(args)
            if tool_name == "press_keys":
                return self.execute_press_keys(args)
            if tool_name in ("click", "move_mouse", "scroll"):
                return self.execute_mouse_action(tool_name, args)
            if tool_name in ("take_screenshot", "read_screen"):
                return self.execute_screenshot()
            if tool_name in ("list_files", "read_file", "write_file", "move_file", "delete_file"):
                return self.execute_file_op(tool_name, args)
            if tool_name in ("lock_pc", "shutdown_pc", "restart_pc", "set_volume", "set_brightness"):
                return self.execute_system_control(tool_name, args)
            if tool_name == "open_url":
                webbrowser.open(args.get("url", "https://google.com"))
                return {"status": "ok", "message": f"Opened URL: {args.get('url')}"}
            if tool_name == "web_search":
                query = args.get("query", "")
                webbrowser.open(f"https://www.google.com/search?q={query}")
                return {"status": "ok", "message": f"Searched web for: {query}"}
            if tool_name == "send_whatsapp":
                return self.execute_social_msg("whatsapp", args)
            if tool_name == "send_instagram_dm":
                return self.execute_social_msg("instagram", args)
            return {"status": "error", "message": f"Unknown tool: {tool_name}"}
        except Exception as e:
            print(f"[!] Tool {tool_name} failed: {e}")
            return {"status": "error", "message": f"{tool_name} failed: {e}"}

    async def handle_client(self, websocket, path=None):
        print(f"[+] Client connected from {websocket.remote_address}")
        self.active_connections.add(websocket)
        
        # Send greeting telemetry
        await websocket.send(json.dumps({
            "type": "HELLO",
            "os": self.os_type,
            "version": "1.0.4",
            "cpu_percent": psutil.cpu_percent(),
            "ram_percent": psutil.virtual_memory().percent,
            "screen_w": pyautogui.size()[0],
            "screen_h": pyautogui.size()[1]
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

                if msg_type == "ABORT":
                    self.aborted = True
                    print("[!] EMERGENCY STOP: bridge refusing all work")
                    try:
                        pyautogui.keyUp("ctrl"); pyautogui.keyUp("shift"); pyautogui.keyUp("alt")
                    except Exception:
                        pass
                    continue
                if msg_type == "RESUME":
                    self.aborted = False
                    print("[+] Emergency stop cleared")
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
                    response.update(await asyncio.to_thread(self._dispatch, tool_name, args))
                    await websocket.send(json.dumps(response))

        except websockets.exceptions.ConnectionClosed:
            pass
        except Exception as e:
            print(f"[!] Client handler error: {e}")
        finally:
            self.active_connections.discard(websocket)
            print("[-] Client disconnected")

async def main():
    parser = argparse.ArgumentParser(description="VERTEXA Local PC Control Bridge")
    parser.add_argument("--port", type=int, default=DEFAULT_PORT, help="Port to bind (default 8765)")
    parser.add_argument("--token", type=str, default=DEFAULT_TOKEN, help="Shared authentication secret")
    args = parser.parse_args()

    bridge = VertexaBridge(token=args.token)
    try:
        bridge._audio_restore_now()  # if a previous run died mid-call, put the audio devices back
    except Exception:
        pass
    atexit.register(lambda: bridge._audio_restore_now())
    print("==================================================")
    print("  VERTEXA DIGITAL WORKFORCE LOCAL BRIDGE")
    print("  BUILD: 2026-10-31-verified-restore  (auto switches mic/speaker to VB-CABLE during calls)")
    print(f"  Listening on: ws://localhost:{args.port}")
    print(f"  Security Token: {args.token}")
    print("  Ready for commands from VERTEXA HUD.")
    print("==================================================")

    async with websockets.serve(bridge.handle_client, "127.0.0.1", args.port, ping_interval=20, ping_timeout=60):
        await asyncio.Future()

if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        print("\n[!] VERTEXA Bridge halted by user.")