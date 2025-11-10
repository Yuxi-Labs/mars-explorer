'use client';

import { useEffect, useRef } from 'react';
import { Terminal as XTerm } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import '@xterm/xterm/css/xterm.css';

type TerminalMessageLevel = 'error' | 'success' | 'warning' | 'info' | 'system';

declare global {
  interface Window {
    missionControlTerminalWrite?: (text: string, level?: TerminalMessageLevel) => void;
  }
}

interface TerminalProps {
  onCommand?: (command: string) => void;
}

export default function Terminal({ onCommand }: TerminalProps) {
  const terminalRef = useRef<HTMLDivElement>(null);
  const xtermRef = useRef<XTerm | null>(null);
  const fitAddonRef = useRef<FitAddon | null>(null);

  useEffect(() => {
    if (!terminalRef.current || xtermRef.current) {
      return;
    }

    const term = new XTerm({
      cursorBlink: true,
      cursorStyle: 'block',
      fontFamily: "'Courier New', Courier, monospace",
      fontSize: 14,
      theme: {
        background: '#000000',
        foreground: '#00ff00',
        cursor: '#00ff00',
        cursorAccent: '#000000',
        selectionBackground: '#00d4ff',
        black: '#000000',
        red: '#ff0055',
        green: '#00ff88',
        yellow: '#ffaa00',
        blue: '#00d4ff',
        magenta: '#ff00ff',
        cyan: '#00d4ff',
        white: '#ffffff',
        brightBlack: '#666666',
        brightRed: '#ff0055',
        brightGreen: '#00ff88',
        brightYellow: '#ffaa00',
        brightBlue: '#00d4ff',
        brightMagenta: '#ff00ff',
        brightCyan: '#00d4ff',
        brightWhite: '#ffffff',
      },
      allowProposedApi: true,
    });

    const fitAddon = new FitAddon();
    term.loadAddon(fitAddon);

    term.open(terminalRef.current);
    fitAddon.fit();

    term.writeln('\x1b[1;36m╔════════════════════════════════════════════════════════╗\x1b[0m');
    term.writeln('\x1b[1;36m║         MARS EXPLORER - MISSION CONTROL TERMINAL      ║\x1b[0m');
    term.writeln('\x1b[1;36m╚════════════════════════════════════════════════════════╝\x1b[0m');
    term.writeln('');
    term.writeln('\x1b[1;33mSystem:\x1b[0m Establishing connection to Lumen MX-1...');
    term.writeln('\x1b[1;32mSystem:\x1b[0m Connection established.');
    term.writeln('\x1b[1;32mSystem:\x1b[0m Lumen MX-1 ready for commands.');
    term.writeln('');
    term.writeln('\x1b[90mType "help" for available commands.\x1b[0m');
    term.writeln('');
    term.write('\x1b[1;36mmission-control>\x1b[0m ');

    let line = '';
    const commandHistory: string[] = [];
    let historyIndex = -1;

    term.onData((data) => {
      const code = data.charCodeAt(0);

      if (code === 13) {
        term.write('\r\n');
        if (line.trim()) {
          commandHistory.unshift(line);
          historyIndex = -1;
          onCommand?.(line);
          line = '';
        }
        term.write('\x1b[1;36mmission-control>\x1b[0m ');
        return;
      }

      if (code === 127) {
        if (line.length > 0) {
          line = line.slice(0, -1);
          term.write('\b \b');
        }
        return;
      }

      if (data === '\x1b[A') {
        if (commandHistory.length > 0 && historyIndex < commandHistory.length - 1) {
          historyIndex++;
          term.write('\r\x1b[K');
          term.write('\x1b[1;36mmission-control>\x1b[0m ');
          line = commandHistory[historyIndex];
          term.write(line);
        }
        return;
      }

      if (data === '\x1b[B') {
        if (historyIndex > 0) {
          historyIndex--;
          term.write('\r\x1b[K');
          term.write('\x1b[1;36mmission-control>\x1b[0m ');
          line = commandHistory[historyIndex];
          term.write(line);
        } else if (historyIndex === 0) {
          historyIndex = -1;
          term.write('\r\x1b[K');
          term.write('\x1b[1;36mmission-control>\x1b[0m ');
          line = '';
        }
        return;
      }

      if (code === 3) {
        term.write('^C\r\n');
        line = '';
        term.write('\x1b[1;36mmission-control>\x1b[0m ');
        return;
      }

      if (code === 12) {
        term.clear();
        term.write('\x1b[1;36mmission-control>\x1b[0m ');
        return;
      }

      if (code >= 32 && code < 127) {
        line += data;
        term.write(data);
      }
    });

    const handleResize = () => {
      fitAddon.fit();
    };

    window.addEventListener('resize', handleResize);

    xtermRef.current = term;
    fitAddonRef.current = fitAddon;

    const colorCodes: Record<TerminalMessageLevel, string> = {
      error: '\x1b[1;31m',
      success: '\x1b[1;32m',
      warning: '\x1b[1;33m',
      info: '\x1b[1;36m',
      system: '\x1b[1;35m',
    };

    window.missionControlTerminalWrite = (text, level = 'info') => {
      const colorCode = colorCodes[level] ?? '';
      const reset = '\x1b[0m';
      term.writeln(`${colorCode}${text}${reset}`);
    };

    return () => {
      window.removeEventListener('resize', handleResize);
      window.missionControlTerminalWrite = undefined;
      xtermRef.current = null;
      fitAddonRef.current = null;
      term.dispose();
    };
  }, [onCommand]);

  return (
    <div className="h-full w-full rounded border border-gray-700 bg-black">
      <div ref={terminalRef} className="h-full w-full p-2" />
    </div>
  );
}
