'use client';

import { useEffect, useRef, useState } from 'react';
import { Terminal as XTerm } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import '@xterm/xterm/css/xterm.css';

interface TerminalProps {
  onCommand?: (command: string) => void;
}

export default function Terminal({ onCommand }: TerminalProps) {
  const terminalRef = useRef<HTMLDivElement>(null);
  const xtermRef = useRef<XTerm | null>(null);
  const fitAddonRef = useRef<FitAddon | null>(null);
  const [currentLine, setCurrentLine] = useState('');

  useEffect(() => {
    if (!terminalRef.current || xtermRef.current) return;

    // Initialize xterm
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

    // Welcome message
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

    // Handle user input
    term.onData((data) => {
      const code = data.charCodeAt(0);

      // Enter key
      if (code === 13) {
        term.write('\r\n');
        if (line.trim()) {
          commandHistory.unshift(line);
          historyIndex = -1;
          onCommand?.(line);
          line = '';
        }
        term.write('\x1b[1;36mmission-control>\x1b[0m ');
      }
      // Backspace
      else if (code === 127) {
        if (line.length > 0) {
          line = line.slice(0, -1);
          term.write('\b \b');
        }
      }
      // Arrow up (command history)
      else if (data === '\x1b[A') {
        if (commandHistory.length > 0 && historyIndex < commandHistory.length - 1) {
          historyIndex++;
          // Clear current line
          term.write('\r\x1b[K');
          term.write('\x1b[1;36mmission-control>\x1b[0m ');
          line = commandHistory[historyIndex];
          term.write(line);
        }
      }
      // Arrow down (command history)
      else if (data === '\x1b[B') {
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
      }
      // Ctrl+C
      else if (code === 3) {
        term.write('^C\r\n');
        line = '';
        term.write('\x1b[1;36mmission-control>\x1b[0m ');
      }
      // Ctrl+L (clear screen)
      else if (code === 12) {
        term.clear();
        term.write('\x1b[1;36mmission-control>\x1b[0m ');
      }
      // Regular character
      else if (code >= 32 && code < 127) {
        line += data;
        term.write(data);
      }
    });

    // Handle window resize
    const handleResize = () => {
      fitAddon.fit();
    };
    window.addEventListener('resize', handleResize);

    xtermRef.current = term;
    fitAddonRef.current = fitAddon;

    return () => {
      window.removeEventListener('resize', handleResize);
      term.dispose();
    };
  }, [onCommand]);

  // Public method to write to terminal
  useEffect(() => {
    if (xtermRef.current) {
      (window as any).terminalWrite = (text: string, color?: string) => {
        const colorCodes: Record<string, string> = {
          error: '\x1b[1;31m',
          success: '\x1b[1;32m',
          warning: '\x1b[1;33m',
          info: '\x1b[1;36m',
          system: '\x1b[1;35m',
        };
        const colorCode = color ? colorCodes[color] || '' : '';
        const reset = '\x1b[0m';
        xtermRef.current?.writeln(`${colorCode}${text}${reset}`);
      };
    }
  }, []);

  return (
    <div className="w-full h-full bg-black border border-gray-700 rounded">
      <div ref={terminalRef} className="w-full h-full p-2" />
    </div>
  );
}
