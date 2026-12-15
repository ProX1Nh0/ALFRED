# A.L.F.R.E.D. — KAUÃ ENTERPRISES

Assistente de voz em português brasileiro com interface holográfica. Diga **“Alfred”** ou **“Ei, Alfred”** para chamá-lo. A interface é construída com React, Vite, Three.js e GLSL; o cérebro principal funciona pelo Claude Code Agent SDK através de um bridge local.

O **Claude Code é o provedor principal** e utiliza a sessão já autenticada no computador. Também é possível selecionar modelos compatíveis oferecidos pelo aplicativo local **FreeLLMAPI**. A voz do **ElevenLabs** é opcional; sem ela, o Alfred utiliza os recursos de voz disponíveis no navegador.

> O FreeLLMAPI e o bridge são locais. Uma prévia hospedada na internet pode exibir a interface, mas não acessa automaticamente os serviços que estão no seu computador.

---

## Requisitos

- **Node.js 20 ou superior**.
- **Google Chrome ou Microsoft Edge**, em uma janela normal do navegador.
- **Claude Code instalado e autenticado** para usar o cérebro principal.
- **FreeLLMAPI** em execução no computador, caso queira alternar para os modelos locais.
- **Chave do ElevenLabs** opcional para voz neural e transcrição Scribe.

Depois de clonar o repositório, execute `npm install`. O verificador abaixo faz uma checagem orientativa sem alterar o computador:

```bash
npm run setup
```

## Início rápido

Na pasta do projeto:

```bash
npm install
npm start
```

Abra o endereço informado no terminal — normalmente `http://localhost:5173` — no Chrome ou Edge, clique em **INICIAR** e diga **“Alfred”**.

O comando `npm start` inicia a interface e o bridge juntos. Pressione **Ctrl+C** no terminal para encerrar os dois.

Também é possível executar as partes separadamente:

```bash
npm run bridge
npm run dev
```

## Provedores de IA

### Claude Code

É o provedor padrão. O bridge utiliza a autenticação local do Claude Code e disponibiliza as ferramentas MCP configuradas no computador, respeitando as políticas de segurança do Alfred.

### FreeLLMAPI

O seletor **IA** na interface lista os modelos que o aplicativo FreeLLMAPI disponibiliza no endpoint compatível com OpenAI.

Configure no arquivo local `.env.local`:

```dotenv
FREELLMAPI_BASE_URL=http://127.0.0.1:31415/v1
FREELLMAPI_API_KEY=sua-chave-local
```

A chave é lida somente pelo bridge e não deve ser colocada em variáveis `VITE_`, enviada ao navegador ou enviada ao GitHub. O FreeLLMAPI funciona como provedor de texto: não recebe automaticamente as ferramentas MCP, o controle do navegador, os arquivos, a câmera ou os controles da interface disponíveis no modo Claude.

## Voz e idioma

- O reconhecimento de voz do navegador está configurado para **português do Brasil (`pt-BR`)**.
- A transcrição do ElevenLabs Scribe solicita o idioma português (`por`).
- A voz ElevenLabs selecionada para o Alfred é o padrão quando a integração está configurada.
- Se a voz neural não estiver disponível, o sistema procura uma voz de síntese instalada em português brasileiro.

Para habilitar o ElevenLabs, configure `ELEVENLABS_API_KEY` no ambiente local ou na configuração do servidor MCP do ElevenLabs em `~/.claude.json`. O ID de voz pode ser definido por `ALFRED_VOICE_ID`.

O microfone exige permissão do navegador. Use Chrome ou Edge em `localhost` ou em uma origem HTTPS segura. Pré-visualizações incorporadas em editores podem bloquear o microfone.

## Controles

| Tecla ou comando | Ação |
|---|---|
| **“Alfred” / “Ei, Alfred”** | Acordar o assistente |
| **Espaço** | Falar sem usar a palavra de ativação |
| Falar durante uma resposta | Interromper o Alfred |
| **V** | Alternar a voz de sistema disponível |
| **Escape** | Colocar em espera |
| **D** | Abrir o painel de diagnóstico |
| **T** | Executar um teste curto de áudio |
| **G** | Mostrar ou ocultar a orientação de gestos |

## Configuração

Copie `.env.example` para `.env.local` e configure somente o que for necessário. O arquivo `.env.local` é ignorado pelo Git.

### Bridge

As variáveis de configuração herdadas da base original ainda usam o prefixo `JARVIS_` por compatibilidade. Não troque esse prefixo sem atualizar também o código.

| Variável | Função |
|---|---|
| `JARVIS_BRIDGE_PORT` | Porta do bridge (padrão: `8787`) |
| `JARVIS_BRIDGE_HOST` | Interface de rede (padrão: `127.0.0.1`) |
| `JARVIS_ALLOWED_ORIGINS` | Origens adicionais autorizadas para o WebSocket |
| `JARVIS_ALLOWED_HOSTS` | Nomes de host adicionais aceitos |
| `JARVIS_MODEL` | Modelo Claude usado pelo bridge |
| `JARVIS_EFFORT` | Nível de esforço de raciocínio |
| `JARVIS_MCP_SERVERS` | Lista de servidores MCP permitidos |
| `JARVIS_ACCOUNT_CONNECTORS` | Permite conectores da conta Claude quando definido como `1` |
| `JARVIS_DISABLE` | Desativa capacidades como `browser`, `camera` ou `interface` |
| `JARVIS_WORKSPACE` | Diretório de trabalho do agente |
| `JARVIS_FILE_ROOTS` | Diretórios adicionais permitidos para ferramentas de arquivo |
| `JARVIS_ALLOW_WRITES` | Habilita ações com efeitos quando definido como `1` |
| `ALFRED_VOICE_ID` | ID da voz ElevenLabs usada pelo Alfred |
| `ELEVENLABS_API_KEY` | Chave opcional do ElevenLabs |
| `FREELLMAPI_BASE_URL` | Endereço local do FreeLLMAPI |
| `FREELLMAPI_API_KEY` | Chave local do FreeLLMAPI |

### Interface (Vite)

| Variável | Função |
|---|---|
| `VITE_BACKEND` | `bridge` (padrão) ou `direct` |
| `VITE_BRIDGE_URL` | Endereço WebSocket do bridge |
| `VITE_TTS_ENGINE` | Voz de sistema ou `kokoro` |
| `VITE_KOKORO_VOICE` | Voz usada pelo Kokoro |
| `VITE_USE_ELEVENLABS` | Preferência pela voz ElevenLabs |
| `VITE_ANTHROPIC_API_KEY` | Chave para o modo direto; não use em implantação pública |

**Atenção:** variáveis com prefixo `VITE_` são incorporadas ao código entregue ao navegador. Nunca coloque nelas chaves privadas do FreeLLMAPI ou do ElevenLabs.

## Segurança e permissões

O bridge começa em modo **somente leitura** para ações externas. Ações que enviam, clicam, apagam, instalam ou alteram algo ficam bloqueadas por padrão.

Para habilitar ferramentas com efeitos reais, use conscientemente:

```bash
npm run bridge:writes
```

Ou, ao iniciar as duas partes juntas:

```bash
npm start -- --writes
```

Faça isso somente depois de revisar a política em `bridge/policy.mjs`. A ativação amplia o que o agente pode fazer no computador.

O bridge escuta em `127.0.0.1` por padrão. Não o exponha à rede sem autenticação e sem revisar as regras de origem e de host. Arquivos de ambiente e credenciais não devem ser enviados ao repositório.

## Testes e compilação

```bash
npm test
npm run build
npm run lint
```

O fluxo do GitHub Actions executa os testes e a compilação a cada envio para o repositório.

## Licença

Este projeto mantém a licença MIT da base original. Consulte o arquivo [LICENSE](./LICENSE) e os créditos em `public/audio/CREDITS.md` para informações sobre os recursos incluídos.
