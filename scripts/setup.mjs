#!/usr/bin/env node
// ALFRED preflight — a friendly, advisory check you run with `npm run setup`.
//
// It changes nothing and installs nothing. It looks at your machine, tells you
// what is ready and what is missing, and prints the two commands that start
// ALFRED. Every check degrades to a single friendly line if something is not
// there, and the script always exits 0 — it is advice, not a gate.

import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const tick = '  ok  ';
const warn = ' note ';
const info = '  ·   ';

function line(tag, msg) {
  console.log(`[${tag}] ${msg}`);
}

console.log('');
console.log('Verificação inicial do Alfred — conferindo o computador (nada será alterado)');
console.log('------------------------------------------------------------');

// --- Node version --------------------------------------------------------
try {
  const major = Number(process.versions.node.split('.')[0]);
  if (Number.isFinite(major) && major >= 20) {
    line(tick, `Node.js ${process.versions.node} (versão 20 ou superior).`);
  } else {
    line(warn, `Node.js ${process.versions.node} está abaixo da versão 20. Atualize para executar o bridge.`);
  }
} catch {
  line(warn, 'Não foi possível ler a versão do Node.js. O Alfred precisa da versão 20 ou superior.');
}

// --- Claude CLI on PATH ---------------------------------------------------
let claudeFound = false;
try {
  const res = spawnSync('claude', ['--version'], { encoding: 'utf8', timeout: 10000 });
  if (res.status === 0 && res.stdout) {
    claudeFound = true;
    line(tick, `Claude CLI encontrado: ${res.stdout.trim()}`);
  }
} catch {
  // ignore — handled below
}
if (!claudeFound) {
  line(warn, 'Claude CLI não encontrado no PATH.');
  line(info, 'Instale com: npm install -g @anthropic-ai/claude-code');
  line(info, '  (or the platform installer at https://docs.claude.com/en/docs/claude-code)');
  line(info, 'Depois execute `claude` e conclua o login. O bridge reutiliza essa sessão — não é necessária chave de API.');
}

// --- ~/.claude.json and MCP servers --------------------------------------
const claudeJsonPath = join(homedir(), '.claude.json');
let mcpCount = 0;
try {
  const raw = readFileSync(claudeJsonPath, 'utf8');
  let parsed = {};
  try {
    parsed = JSON.parse(raw);
  } catch {
    parsed = {};
  }
  const servers = parsed && typeof parsed.mcpServers === 'object' && parsed.mcpServers ? parsed.mcpServers : {};
  mcpCount = Object.keys(servers).length;
  if (mcpCount > 0) {
    line(tick, `~/.claude.json encontrado com ${mcpCount} servidor${mcpCount === 1 ? '' : 'es'} MCP configurado${mcpCount === 1 ? '' : 's'}.`);
  } else {
    line(info, '~/.claude.json encontrado, mas ainda não há servidores MCP configurados. O Alfred continua respondendo e controlando a própria interface.');
  }
} catch {
  line(info, '~/.claude.json ainda não encontrado. Ele aparece após executar `claude` e entrar na conta. O Alfred funciona mesmo sem servidores MCP.');
}

// Read local-only settings without printing their values.
function localEnvValue(name) {
  try {
    const raw = readFileSync(join(process.cwd(), '.env.local'), 'utf8')
    const line = raw.split(/\r?\n/).find((item) => {
      const match = item.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=/)
      return match && match[1] === name
    })
    if (!line) return ''
    const value = line.slice(line.indexOf('=') + 1).trim()
    return value.replace(/^(['"])(.*)\1$/, '$2').replace(/\s+#.*$/, '')
  } catch {
    return ''
  }
}

const freeLlmKey = localEnvValue('FREELLMAPI_API_KEY');
if (freeLlmKey) {
  line(tick, 'Provedor local FreeLLMAPI configurado — o seletor poderá listar os modelos.');
} else {
  line(info, 'FreeLLMAPI não configurado — Claude Code continua sendo o cérebro padrão.');
}

// --- ElevenLabs key (local env, shell env or the elevenlabs MCP entry) ----
function findElevenLabsKey() {
  if (localEnvValue('ELEVENLABS_API_KEY') || (process.env.ELEVENLABS_API_KEY && process.env.ELEVENLABS_API_KEY.trim())) {
    return 'environment (ELEVENLABS_API_KEY)';
  }
  try {
    const raw = readFileSync(claudeJsonPath, 'utf8');
    const parsed = JSON.parse(raw);
    const servers = parsed && parsed.mcpServers ? parsed.mcpServers : {};
    const el = servers.elevenlabs;
    const env = el && el.env ? el.env : {};
    if (env.ELEVENLABS_API_KEY && String(env.ELEVENLABS_API_KEY).trim()) {
      return 'the elevenlabs MCP server in ~/.claude.json';
    }
  } catch {
    // ignore — no key discoverable
  }
  return null;
}

const elSource = findElevenLabsKey();
if (elSource) {
  line(tick, `Voz premium disponível — chave do ElevenLabs encontrada em ${elSource}.`);
} else {
  line(info, 'Nenhuma chave do ElevenLabs encontrada — Alfred usará a voz do navegador.');
  line(info, '  Opcional: adicione ELEVENLABS_API_KEY para habilitar a voz e a transcrição Scribe. O plano gratuito já serve para testes.');
}

// --- How to run ----------------------------------------------------------
console.log('');
console.log('Para executar o Alfred, abra dois terminais:');
console.log('  1)  npm run bridge      # cérebro (Claude Code)');
console.log('  2)  npm run dev         # interface (abra http://localhost:5173 no Chrome)');
console.log('');
console.log('Depois clique em INICIAR e diga "Alfred".');
console.log('Para permitir ações reais (celular, navegador e envios), execute `npm run bridge:writes` em vez de `npm run bridge`.');
console.log('');

process.exit(0);
