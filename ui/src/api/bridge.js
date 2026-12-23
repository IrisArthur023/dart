let bridgePromise

function createBridge() {
  return new Promise((resolve, reject) => {
    const target = window

    if (!target.QWebChannel || !target.qt?.webChannelTransport) {
      reject(new Error('The PyQt desktop bridge is unavailable.'))
      return
    }

    new target.QWebChannel(target.qt.webChannelTransport, (channel) => {
      target.surgeBridge = channel.objects.surge
      resolve(target.surgeBridge)
    })
  })
}

export function initializeBridge() {
  if (!bridgePromise) {
    bridgePromise = createBridge()
  }
  return bridgePromise
}

export async function callBridge(method, ...args) {
  const bridge = await initializeBridge()
  const requestId = `surge-${Date.now()}-${Math.random().toString(16).slice(2)}`

  return new Promise((resolve, reject) => {
    const timeout = window.setTimeout(() => {
      delete window.__surgePending[requestId]
      reject(new Error('The desktop data request timed out.'))
    }, 8000)

    window.__surgePending ||= {}
    window.__surgePending[requestId] = (result) => {
      window.clearTimeout(timeout)
      delete window.__surgePending[requestId]

      try {
        const packet = JSON.parse(result)
        if (packet.ok) resolve(packet.data)
        else reject(new Error(packet.error || 'The desktop request failed.'))
      } catch (error) {
        reject(error)
      }
    }

    bridge[method](requestId, ...args)
  })
}
