import { useEffect, useState } from 'react'

type Resposta<T> = {
  url: string | null
  dados: T | null
  erro: string | null
}

export function useFetch<T>(url: string | null) {
  const [resposta, setResposta] = useState<Resposta<T>>({
    url: null,
    dados: null,
    erro: null,
  })
  const [tentativa, setTentativa] = useState(0)

  useEffect(() => {
    if (!url) return

    const controle = new AbortController()
    setResposta((atual) =>
      atual.url === url ? atual : { url: null, dados: null, erro: null },
    )

    fetch(url, { signal: controle.signal })
      .then((respostaApi) => {
        if (!respostaApi.ok) throw new Error(`HTTP ${respostaApi.status}`)
        return respostaApi.json() as Promise<T>
      })
      .then((dados) => setResposta({ url, dados, erro: null }))
      .catch((erro: Error) => {
        if (erro.name !== 'AbortError') {
          setResposta({ url, dados: null, erro: erro.message })
        }
      })

    return () => controle.abort()
  }, [url, tentativa])

  const atual = resposta.url === url
  return {
    dados: atual ? resposta.dados : null,
    erro: atual ? resposta.erro : null,
    carregando: !!url && !atual,
    tentarNovamente: () => setTentativa((valor) => valor + 1),
  }
}
