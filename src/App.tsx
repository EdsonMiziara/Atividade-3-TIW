import { useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { useFetch } from './hooks/useFetch'
import { useLocalStorage } from './hooks/useLocalStorage'

type NomeDecada = {
  periodo: string
  frequencia: number
}

type NomeIBGE = {
  nome: string
  sexo: string | null
  localidade: string | null
  res: NomeDecada[]
}

type RankingIBGE = {
  localidade: string
  sexo: string | null
  res: RankingItem[]
}

type RankingItem = {
  ranking: number
  nome: string
  frequencia: number
}

const API_NOMES = 'https://servicodados.ibge.gov.br/api/v2/censos/nomes'
const DECADAS = ['1930', '1940', '1950', '1960', '1970', '1980', '1990', '2000', '2010']
const CORES = ['#7c3aed', '#ea580c', '#0891b2']

function normalizarNome(nome: string) {
  return nome
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z]/g, '')
}

function App() {
  const [entrada, setEntrada] = useState('')
  const [nomesConsulta, setNomesConsulta] = useState(['ANA', 'JOAO'])
  const [favoritos, setFavoritos] = useLocalStorage<string[]>('nomes-favoritos', ['ANA', 'JOAO'])
  const [decada, setDecada] = useState('1990')
  const [sexo, setSexo] = useState('F')

  const nomesUrl = nomesConsulta.length
    ? `${API_NOMES}/${nomesConsulta.map(normalizarNome).join('|')}`
    : null
  const nomes = useFetch<NomeIBGE[]>(nomesUrl)
  const rankingUrl = `${API_NOMES}/ranking?decada=${decada}&sexo=${sexo}`
  const ranking = useFetch<RankingIBGE[]>(rankingUrl)
  const itensRanking = ranking.dados?.[0]?.res ?? []

  const dadosNormalizados = useMemo(
    () =>
      (nomes.dados ?? []).map((item) => ({
        ...item,
        nome: item.nome.toUpperCase(),
      })),
    [nomes.dados],
  )

  const maximo = useMemo(() => {
    const valores = dadosNormalizados.flatMap((item) =>
      item.res.map((ponto) => ponto.frequencia),
    )
    return Math.max(1, ...valores)
  }, [dadosNormalizados])

  function buscar(event: FormEvent) {
    event.preventDefault()
    const nomesDigitados = entrada
      .split(',')
      .map(normalizarNome)
      .filter(Boolean)
      .slice(0, 3)

    if (nomesDigitados.length) setNomesConsulta([...new Set(nomesDigitados)])
  }

  function alternarFavorito(nome: string) {
    setFavoritos((atuais) =>
      atuais.includes(nome)
        ? atuais.filter((favorito) => favorito !== nome)
        : [...atuais, nome].slice(-12),
    )
  }

  return (
    <main className="min-h-screen bg-[#f7f8fc] text-slate-900">
      <header className="border-b border-violet-100 bg-white/90">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.24em] text-violet-600">Censo 2010 · IBGE</p>
            <h1 className="mt-1 text-2xl font-black tracking-tight md:text-3xl">Atlas dos nomes</h1>
          </div>
          <div className="hidden rounded-full bg-violet-50 px-4 py-2 text-sm font-semibold text-violet-700 sm:block">
            Popularidade por década
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl space-y-7 px-5 py-8">
        <section className="rounded-[28px] bg-[#17152b] p-6 text-white shadow-xl shadow-violet-950/10 md:p-8">
          <p className="text-sm font-semibold text-violet-300">Descubra uma geração</p>
          <h2 className="mt-2 max-w-xl text-3xl font-black leading-tight md:text-5xl">
            Como os nomes atravessaram o Brasil?
          </h2>

          <form onSubmit={buscar} className="mt-7 flex flex-col gap-3 sm:flex-row">
            <input
              value={entrada}
              onChange={(event) => setEntrada(event.target.value)}
              className="min-w-0 flex-1 rounded-2xl border border-white/10 bg-white/10 px-5 py-4 text-base text-white outline-none placeholder:text-white/45 focus:border-violet-400"
              placeholder="Ex: Ana, João, Maria"
              aria-label="Nomes para comparar"
            />
            <button
              type="submit"
              className="rounded-2xl bg-violet-500 px-6 py-4 font-bold transition hover:bg-violet-400"
            >
              Explorar nomes
            </button>
          </form>
          <p className="mt-3 text-xs text-violet-200/70">Separe até 3 nomes por vírgula.</p>
        </section>

        {favoritos.length > 0 && (
          <section>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-black">Favoritos</h2>
              <button
                type="button"
                onClick={() => setFavoritos([])}
                className="text-sm font-bold text-violet-600 hover:text-violet-800"
              >
                Limpar todos
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {favoritos.map((nome) => (
                <button
                  key={nome}
                  type="button"
                  onClick={() => setNomesConsulta([nome])}
                  className="group flex items-center gap-2 rounded-full border border-violet-100 bg-white px-4 py-2 text-sm font-bold shadow-sm"
                >
                  {nome}
                  <span
                    role="button"
                    tabIndex={0}
                    onClick={(event) => {
                      event.stopPropagation()
                      alternarFavorito(nome)
                    }}
                    className="text-violet-400 group-hover:text-red-500"
                    aria-label={`Remover ${nome} dos favoritos`}
                  >
                    ×
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}

        <section className="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm md:p-7">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-violet-600">Comparativo</p>
              <h2 className="mt-1 text-2xl font-black">Frequência ao longo das décadas</h2>
            </div>
            {dadosNormalizados.length > 0 && (
              <div className="flex gap-3">
                {dadosNormalizados.map((item, indice) => (
                  <button
                    key={item.nome}
                    type="button"
                    onClick={() => alternarFavorito(item.nome)}
                    className="flex items-center gap-2 rounded-full border border-slate-200 px-3 py-2 text-sm font-bold"
                  >
                    <span className="h-3 w-3 rounded-full" style={{ background: CORES[indice] }} />
                    {item.nome}
                    <span aria-hidden="true">{favoritos.includes(item.nome) ? '♥' : '♡'}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {nomes.carregando && (
            <div className="grid h-80 grid-cols-9 gap-3" aria-label="Carregando gráfico">
              {DECADAS.map((decadaItem) => (
                <div key={decadaItem} className="flex items-end">
                  <div className="h-full w-full animate-pulse rounded-t-xl bg-slate-100" />
                </div>
              ))}
            </div>
          )}

          {nomes.erro && (
            <div className="flex h-80 flex-col items-center justify-center rounded-2xl bg-red-50 text-center">
              <p className="font-bold text-red-700">Não foi possível carregar os dados</p>
              <p className="mt-1 text-sm text-red-600">{nomes.erro}</p>
              <button
                type="button"
                onClick={nomes.tentarNovamente}
                className="mt-4 rounded-xl bg-red-600 px-4 py-2 text-sm font-bold text-white"
              >
                Tentar novamente
              </button>
            </div>
          )}

          {!nomes.carregando && !nomes.erro && dadosNormalizados.length === 0 && (
            <div className="flex h-80 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 text-center">
              <p className="text-4xl">∅</p>
              <p className="mt-2 font-bold">Nenhum nome encontrado</p>
              <p className="mt-1 text-sm text-slate-500">Confira a escrita e tente outro nome.</p>
            </div>
          )}

          {!nomes.carregando && !nomes.erro && dadosNormalizados.length > 0 && (
            <div className="overflow-x-auto">
              <div className="min-w-[720px]">
                <div className="flex h-80 items-end gap-2 border-b border-slate-200 px-2">
                  {DECADAS.map((decadaItem) => (
                    <div key={decadaItem} className="flex h-full flex-1 items-end justify-center gap-1">
                      {dadosNormalizados.map((item, indice) => {
                        const ponto = item.res.find((valor) => valor.periodo.includes(decadaItem))
                        const altura = ponto ? Math.max(3, (ponto.frequencia / maximo) * 100) : 0
                        return (
                          <div className="flex h-full flex-1 items-end" key={item.nome}>
                            <div
                              title={`${item.nome}: ${ponto?.frequencia?.toLocaleString('pt-BR') ?? 0}`}
                              className="w-full rounded-t-md transition-all duration-500"
                              style={{ height: `${altura}%`, background: CORES[indice] }}
                            />
                          </div>
                        )
                      })}
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-9 gap-2 px-2 pt-3 text-center text-xs font-bold text-slate-500">
                  {DECADAS.map((decadaItem) => <span key={decadaItem}>{decadaItem}</span>)}
                </div>
              </div>
            </div>
          )}
        </section>

        <section className="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm md:p-7">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-orange-600">Top 20</p>
              <h2 className="mt-1 text-2xl font-black">Ranking nacional</h2>
            </div>
            <div className="flex gap-2">
              <select
                value={decada}
                onChange={(event) => setDecada(event.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 font-bold outline-none focus:border-violet-400"
                aria-label="Década do ranking"
              >
                {DECADAS.map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
              <select
                value={sexo}
                onChange={(event) => setSexo(event.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 font-bold outline-none focus:border-violet-400"
                aria-label="Sexo do ranking"
              >
                <option value="F">Feminino</option>
                <option value="M">Masculino</option>
              </select>
            </div>
          </div>

          {ranking.carregando && (
            <div className="grid gap-2 sm:grid-cols-2">
              {Array.from({ length: 10 }).map((_, indice) => (
                <div key={indice} className="h-14 animate-pulse rounded-xl bg-slate-100" />
              ))}
            </div>
          )}

          {ranking.erro && (
            <div className="rounded-2xl bg-red-50 p-6 text-center">
              <p className="font-bold text-red-700">Não foi possível carregar o ranking.</p>
              <button
                type="button"
                onClick={ranking.tentarNovamente}
                className="mt-3 rounded-xl bg-red-600 px-4 py-2 text-sm font-bold text-white"
              >
                Tentar novamente
              </button>
            </div>
          )}

          {!ranking.carregando && !ranking.erro && itensRanking.length === 0 && (
            <p className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-slate-500">
              Nenhum resultado encontrado para esta combinação.
            </p>
          )}

          {!ranking.carregando && !ranking.erro && itensRanking.length > 0 && (
            <ol className="grid gap-2 sm:grid-cols-2">
              {itensRanking.slice(0, 20).map((item, indice) => (
                <li
                  key={`${item.nome}-${indice}`}
                  className="flex items-center gap-3 rounded-xl border border-slate-100 px-3 py-3"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-violet-50 text-sm font-black text-violet-700">
                    {item.ranking || indice + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => setNomesConsulta([item.nome.toUpperCase()])}
                    className="min-w-0 flex-1 text-left font-bold hover:text-violet-700"
                  >
                    {item.nome}
                  </button>
                  <span className="text-xs font-semibold text-slate-500">
                    {item.frequencia.toLocaleString('pt-BR')}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </main>
  )
}

export default App
