export interface TwitchChatMessage {
  username: string
  text: string
  timestamp: number
}

export function connectTwitchChat(
  channelName: string,
  onMessage: (msg: TwitchChatMessage) => void,
  onStatusChange: (status: 'connecting' | 'connected' | 'disconnected' | 'error') => void,
): () => void {
  const cleanChannel = channelName.trim().toLowerCase().replace(/^#/, '')
  if (!cleanChannel) {
    onStatusChange('error')
    return () => {}
  }

  onStatusChange('connecting')
  const ws = new WebSocket('wss://irc-ws.chat.twitch.tv:443')
  const nick = `justinfan${Math.floor(10000 + Math.random() * 89999)}`

  ws.addEventListener('open', () => {
    ws.send('CAP REQ :twitch.tv/tags twitch.tv/commands')
    ws.send(`NICK ${nick}`)
    ws.send(`JOIN #${cleanChannel}`)
    onStatusChange('connected')
  })

  ws.addEventListener('message', (event) => {
    const raw = typeof event.data === 'string' ? event.data : ''
    const lines = raw.split('\r\n')
    for (const line of lines) {
      if (!line) continue
      if (line.startsWith('PING')) {
        ws.send('PONG :tmi.twitch.tv')
        continue
      }
      const privMatch = line.match(/(?:display-name=([^;]*);.*?)?:([^!]+)![^ ]+ PRIVMSG #[^ ]+ :(.*)$/)
      if (privMatch) {
        const username = (privMatch[1] || privMatch[2] || 'Chat').trim()
        const text = (privMatch[3] || '').trim()
        if (text) {
          onMessage({ username, text, timestamp: Date.now() })
        }
      }
    }
  })

  ws.addEventListener('error', () => {
    onStatusChange('error')
  })

  ws.addEventListener('close', () => {
    onStatusChange('disconnected')
  })

  return () => {
    if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
      ws.close()
    }
  }
}

export function parseChatCommand(text: string): {
  kind: 'vote' | 'switch'
  value: string
} | null {
  const cmd = text.trim().toLowerCase().split(/\s+/)[0]
  const arg = text.trim().toLowerCase().split(/\s+/)[1]

  if (cmd === '!kopf' || cmd === '!zahl') return { kind: 'vote', value: cmd.slice(1) }
  if (cmd === '!rot' || cmd === '!schwarz' || cmd === '!bild' || cmd === '!zahlkarte' || cmd === '!ass') {
    return { kind: 'vote', value: cmd.slice(1) }
  }
  if (/^![1-6]$/.test(cmd)) return { kind: 'vote', value: `w6:${cmd.slice(1)}` }
  if (cmd === '!w6' && arg && /^[1-6]$/.test(arg)) return { kind: 'vote', value: `w6:${arg}` }

  if (cmd === '!muenze' || cmd === '!münze') return { kind: 'switch', value: 'coin' }
  if (cmd === '!wuerfel' || cmd === '!würfel') return { kind: 'switch', value: 'dice' }
  if (cmd === '!karte') return { kind: 'switch', value: 'card' }
  if (cmd === '!nochmal') return { kind: 'switch', value: 'restart' }

  return null
}
