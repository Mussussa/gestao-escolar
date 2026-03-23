import React, { useState, useEffect } from "react";
import api from "../api/api";
import { calcularStatusAluno } from "../utils/avaliador";
import * as XLSX from "xlsx";
import "../styler/painel-notas.css"; // Certifique-se de criar este ficheiro

const PainelNotas = ({ turmaId, disciplinaId }) => {
  const [configuracoes, setConfiguracoes] = useState([]);
  const [alunos, setAlunos] = useState([]);
  const [editandoPesos, setEditandoPesos] = useState(false);
  const [carregando, setCarregando] = useState(true);

  const [tempConfig, setTempConfig] = useState([
    { nome: "Teste 1", peso: 50 },
    { nome: "Teste 2", peso: 50 },
  ]);

  const exportarExcel = () => {
    if (alunos.length === 0) return alert("Não há dados para exportar.");

    const dadosParaExportar = alunos.map((aluno) => {
      const linha = {
        "Nome do Estudante": aluno.nome,
        "Frequência (%)": `${aluno.percPresenca}%`,
      };

      configuracoes.forEach((conf) => {
        const notaEncontrada = aluno.notas?.find(
          (n) => n.configuracaoId === conf.id,
        );
        linha[`${conf.nome} (${conf.peso}%)`] = notaEncontrada
          ? `${notaEncontrada.valor}%`
          : "---";
      });

      linha["Média Final"] = `${aluno.mf}%`;
      linha["Resultado"] = aluno.statusFinal;

      return linha;
    });

    const ws = XLSX.utils.json_to_sheet(dadosParaExportar);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Pauta de Notas");

    XLSX.writeFile(wb, `Pauta_${turmaId}_Disciplina_${disciplinaId}.xlsx`);
  };

  useEffect(() => {
    if (turmaId && disciplinaId) {
      carregarDados();
    }
  }, [disciplinaId, turmaId]);

  const carregarDados = async () => {
    try {
      setCarregando(true);
      const [resConf, resPauta] = await Promise.all([
        api.get(`/professor/configuracao-notas/${disciplinaId}`),
        api.get(`/professor/pauta/${turmaId}/${disciplinaId}`),
      ]);

      const dadosConfig = Array.isArray(resConf.data) ? resConf.data : [];
      const dadosAlunosRaw = Array.isArray(resPauta.data) ? resPauta.data : [];

      const alunosCalculados = dadosAlunosRaw.map((aluno) => {
        const calculos = calcularStatusAluno(
          aluno.notas || [],
          dadosConfig,
          aluno.totalPresencas || 0,
          aluno.aulas_planejadas || 30,
        );
        return { ...aluno, ...calculos };
      });

      setConfiguracoes(dadosConfig);
      setAlunos(alunosCalculados);

      if (dadosConfig.length > 0) {
        setTempConfig(dadosConfig);
      }
    } catch (err) {
      console.error("Erro ao buscar dados da pauta:", err);
    } finally {
      setCarregando(false);
    }
  };

  const salvarConfiguracao = async () => {
    if (!disciplinaId) return alert("ID da disciplina não encontrado.");
    const soma = tempConfig.reduce((acc, curr) => acc + Number(curr.peso), 0);
    if (soma !== 100)
      return alert("A soma dos pesos deve ser exatamente 100%!");

    try {
      const payload = {
        disciplinaId: disciplinaId,
        testes: tempConfig.map((t) => ({
          nome: t.nome.trim(),
          peso: Number(t.peso),
        })),
      };
      await api.post("/professor/configuracao-notas", payload);
      alert("Configuração salva com sucesso!");
      setEditandoPesos(false);
      carregarDados();
    } catch (err) {
      alert(err.response?.data?.erro || "Erro ao salvar");
    }
  };

const handleSalvarNota = async (alunoId, configId, valor, tipo = "TESTE") => {
    if (valor === "") return;
    let notaNum = parseFloat(valor);
    if (isNaN(notaNum) || notaNum > 100 || notaNum < 0) {
      alert("A nota deve estar entre 0 e 100%");
      return;
    }

    // 1. Procurar o aluno atual e simular as novas notas
    const alunoAtual = alunos.find((a) => a.id === alunoId);
    let notasSimuladas = [...(alunoAtual.notas || [])];
    
    // Atualizar ou inserir a nova nota na simulação
    const indexNota = notasSimuladas.findIndex(n => n.configuracaoId === configId && n.tipo === tipo);
    if (indexNota >= 0) {
      notasSimuladas[indexNota].valor = notaNum;
    } else {
      notasSimuladas.push({ configuracaoId: configId, valor: notaNum, tipo });
    }

    // 2. Recalcular o resultado final na hora com o avaliador.js
    const calculoNovo = calcularStatusAluno(
      notasSimuladas,
      configuracoes,
      alunoAtual.totalPresencas || 0,
      alunoAtual.aulas_planejadas || 30
    );

    try {
      const payload = {
        notas: [
          {
            alunoId,
            disciplinaId,
            configuracaoId: configId,
            valor: notaNum,
            tipo,
          },
        ],
        // 3. Adicionar o Resultado Final no payload para o Backend guardar
        resultadoFinal: {
          alunoId,
          disciplinaId,
          mediaFinal: calculoNovo.mf === "-" ? null : Number(calculoNovo.mf),
          situacao: calculoNovo.situacao,
          statusFinal: calculoNovo.statusFinal
        }
      };

      await api.post("/professor/notas", payload);
      carregarDados();
    } catch (err) {
      console.error("Erro ao salvar nota", err);
    }
  };

  if (carregando)
    return <div className="loading-mensagem">Carregando Pauta...</div>;

  return (
    <div className="painel-container">
      <div className="painel-header">
        <div className="titulos">
          <h1>Lançamento de Notas (%)</h1>
          <p>Mínimo 80% para Aprovação • Presença Mínima 50%</p>
        </div>
        <button
          onClick={() => setEditandoPesos(!editandoPesos)}
          className={editandoPesos ? "btn-cancelar" : "btn-primario"}
        >
          {editandoPesos ? "Cancelar" : "Configurar Pesos"}
        </button>
      </div>

      {editandoPesos && (
        <div className="configuracao-card">
          <h2>Estrutura de Avaliação</h2>
          <div className="pesos-grid">
            {tempConfig.map((item, index) => (
              <div key={index} className="peso-item">
                <input
                  className="input-texto"
                  placeholder="Nome do Teste"
                  value={item.nome}
                  onChange={(e) => {
                    const newC = [...tempConfig];
                    newC[index].nome = e.target.value;
                    setTempConfig(newC);
                  }}
                />
                <input
                  type="number"
                  className="input-numero"
                  value={item.peso}
                  onChange={(e) => {
                    const newC = [...tempConfig];
                    newC[index].peso = e.target.value;
                    setTempConfig(newC);
                  }}
                />
                <span className="percent-icon">%</span>
                <button
                  onClick={() =>
                    setTempConfig(tempConfig.filter((_, i) => i !== index))
                  }
                  className="btn-remover"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
          <div className="acoes-configuracao">
            <button
              onClick={() =>
                setTempConfig([...tempConfig, { nome: "", peso: 0 }])
              }
              className="btn-secundario"
            >
              + Adicionar Teste
            </button>
            <button onClick={salvarConfiguracao} className="btn-sucesso">
              Gravar Pesos
            </button>
            <button onClick={exportarExcel} className="btn-excel">
              📊 Exportar Excel
            </button>
          </div>
        </div>
      )}

      {/* ÁREA DA TABELA RESPONSIVA */}
      <div className="table-wrapper">
        <table className="tabela-notas">
          <thead>
            <tr className="tr-header">
              <th rowSpan="2" className="sticky-col th-aluno">
                Estudante / Frequência
              </th>

              {configuracoes.map((c) => (
                <th
                  key={`header-${c.id}`}
                  colSpan="3"
                  className="th-teste"
                  style={{ color: "black" }}
                >
                  {c.nome} <span>({c.peso}%)</span>
                </th>
              ))}

              <th rowSpan="2" className="th-mf">
                Média Final (%)
              </th>
              <th rowSpan="2" className="th-resultado">
                Resultado
              </th>
            </tr>

            <tr className="tr-subheader">
              {configuracoes.map((c) => (
                <React.Fragment key={`subheader-${c.id}`}>
                  <th className="th-sub">Nota</th>
                  <th className="th-sub th-r1">R1</th>
                  <th className="th-sub th-r2">R2</th>
                </React.Fragment>
              ))}
            </tr>
          </thead>

          <tbody>
            {alunos.map((aluno) => {
              const freqBaixa = Number(aluno.percPresenca) < 80;
              return (
                <tr
                  key={aluno.id}
                  className={freqBaixa ? "linha-perigo" : "linha-normal"}
                >
                  <td
                    className={`sticky-col td-aluno ${freqBaixa ? "bg-perigo" : "bg-normal"}`}
                  >
                    <div className="aluno-nome" title={aluno.nome}>
                      {aluno.nome}
                    </div>
                    <div
                      className={`aluno-freq ${freqBaixa ? "text-red" : "text-green"}`}
                    >
                      Frequência: {aluno.percPresenca || 0}%
                    </div>
                  </td>

                  {configuracoes.map((conf) => {
                    const detalhes = aluno.detalhesTestes?.[conf.id] || {};

                    return (
                      <React.Fragment key={`inputs-${aluno.id}-${conf.id}`}>
                        <td className="td-nota">
                          <input
                            type="number"
                            placeholder="-"
                            className="input-tabela"
                            defaultValue={detalhes.normal ?? ""}
                            onBlur={(e) =>
                              handleSalvarNota(
                                aluno.id,
                                conf.id,
                                e.target.value,
                                "TESTE",
                              )
                            }
                          />
                        </td>

                        <td className="td-nota bg-r1">
                          {detalhes.precisaR1 || detalhes.r1 !== null ? (
                            <input
                              type="number"
                              placeholder="R1"
                              className="input-tabela input-r1"
                              defaultValue={detalhes.r1 ?? ""}
                              onBlur={(e) =>
                                handleSalvarNota(
                                  aluno.id,
                                  conf.id,
                                  e.target.value,
                                  "REAVALIACAO_1",
                                )
                              }
                            />
                          ) : (
                            <span className="traco">-</span>
                          )}
                        </td>

                        <td className="td-nota bg-r2">
                          {detalhes.precisaR2 || detalhes.r2 !== null ? (
                            <input
                              type="number"
                              placeholder="R2"
                              className="input-tabela input-r2"
                              defaultValue={detalhes.r2 ?? ""}
                              onBlur={(e) =>
                                handleSalvarNota(
                                  aluno.id,
                                  conf.id,
                                  e.target.value,
                                  "REAVALIACAO_2",
                                )
                              }
                            />
                          ) : (
                            <span className="traco">-</span>
                          )}
                        </td>
                      </React.Fragment>
                    );
                  })}

                  <td className="td-mf">
                    {aluno.mf === "-" ? "-" : `${aluno.mf}%`}
                  </td>

                  <td className="td-resultado">
                    <span
                      className={`badge ${aluno.statusFinal?.includes("Alcançou") ? "badge-sucesso" : "badge-falha"}`}
                    >
                      {aluno.statusFinal || "Pendente"}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default PainelNotas;
