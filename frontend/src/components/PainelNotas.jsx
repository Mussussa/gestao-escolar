import React, { useState, useEffect } from "react";
// IMPORTANTE: Use o seu arquivo de api configurado, não o axios puro
import api from "../api/api";
import { calcularStatusAluno } from "../utils/avaliador";

const PainelNotas = ({ turmaId, disciplinaId }) => {
  // Garantimos que comece como array vazio para evitar erro de .map()
  const [configuracoes, setConfiguracoes] = useState([]);
  const [alunos, setAlunos] = useState([]);
  const [editandoPesos, setEditandoPesos] = useState(false);
  const [carregando, setCarregando] = useState(true);

  const [tempConfig, setTempConfig] = useState([
    { nome: "Teste 1", peso: 50 },
    { nome: "Teste 2", peso: 50 },
  ]);

  useEffect(() => {
    if (turmaId && disciplinaId) {
        console.log("Turma:", turmaId, "Disciplina:", disciplinaId);
      carregarDados();
    }
  }, [disciplinaId, turmaId]);

  const carregarDados = async () => {
    try {
      setCarregando(true);
      // Ajustado para usar a instância 'api' e caminhos relativos corretos
      const [resConf, resPauta] = await Promise.all([
        api.get(`/professor/configuracao-notas/${disciplinaId}`),
        api.get(`/professor/pauta/${turmaId}/${disciplinaId}`),
      ]);

      // Validação de segurança: se não for array, vira array vazio
      const dadosConfig = Array.isArray(resConf.data) ? resConf.data : [];
      const dadosAlunos = Array.isArray(resPauta.data) ? resPauta.data : [];

      setConfiguracoes(dadosConfig);
      setAlunos(dadosAlunos);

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
  // 1. Validar se os IDs existem
  if (!disciplinaId) return alert("ID da disciplina não encontrado.");

  // 2. Validar pesos
  const soma = tempConfig.reduce((acc, curr) => acc + Number(curr.peso), 0);
  if (soma !== 100) return alert("A soma dos pesos deve ser exatamente 100%!");

  try {
    // 3. Montar o objeto EXATAMENTE como o backend espera
    const payload = {
      disciplinaId: disciplinaId, // Mantemos como string pois o console mostrou UUID
      testes: tempConfig.map(t => ({
        nome: t.nome.trim(),
        peso: Number(t.peso)
      }))
    };

    console.log("Enviando Payload:", payload); // Verifique se 'testes' é um Array no console

    const response = await api.post("/professor/configuracao-notas", payload);
    
    alert("Configuração salva com sucesso!");
    setEditandoPesos(false);
    carregarDados();
  } catch (err) {
    const msg = err.response?.data?.erro || "Erro ao salvar";
    console.error("Erro detalhado do Backend:", err.response?.data);
    alert(msg);
  }
};

// Dentro do handleSalvarNota, adicione a trava de 20:
const handleSalvarNota = async (alunoId, configId, valor, isExame = false) => {
    if (valor === "") return;
    let notaNum = parseFloat(valor);

    // GARANTIA DE NOTA MÁXIMA 20
    if (notaNum > 20) notaNum = 20;
    if (notaNum < 0) notaNum = 0;

    try {
      // Rota correta conforme o tipo
      const rota = (isExame || configId === "RECORRENCIA") ? "/professor/notas-finais" : "/professor/notas";
      const payload = (isExame || configId === "RECORRENCIA") 
        ? { notasFinais: [{ alunoId, notaExame: isExame ? notaNum : undefined, notaRecorrencia: configId === "RECORRENCIA" ? notaNum : undefined }] }
        : { notas: [{ alunoId, disciplinaId, configuracaoId: configId, valor: notaNum, tipo: "TESTE" }] };

      await api.post(rota, payload);

      setAlunos((prevAlunos) =>
        prevAlunos.map((aluno) => {
          if (aluno.id === alunoId) {
            let novasNotas = [...(aluno.notas || [])];
            let notaExameAtual = isExame ? notaNum : (aluno.notaExame || null);
            let notaRecAtual = configId === "RECORRENCIA" ? notaNum : (aluno.notaRecorrencia || null);

            if (!isExame && configId !== "RECORRENCIA") {
              const idx = novasNotas.findIndex(n => n.configuracaoId === configId);
              if (idx > -1) novasNotas[idx].valor = notaNum;
              else novasNotas.push({ configuracaoId: configId, valor: notaNum });
            }

            // Chama o calculador com a lógica de eliminar as piores notas
            const calculos = calcularStatusAluno(
              novasNotas,
              configuracoes,
              notaExameAtual,
              notaRecAtual
            );

            return { 
                ...aluno, 
                notas: novasNotas, 
                notaExame: notaExameAtual, 
                notaRecorrencia: notaRecAtual, 
                ...calculos 
            };
          }
          return aluno;
        })
      );
    } catch (err) {
      console.error("Erro ao salvar nota", err);
    }
};

  if (carregando)
    return (
      <div className="p-10 text-center font-semibold">Carregando Pauta...</div>
    );

  return (
    <div className="p-6 bg-gray-50 min-h-screen text-black">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">
            Lançamento de Notas
          </h1>
          <p className="text-sm text-gray-500">
            Mínimo 10 para admissão • Escala 0-20
          </p>
        </div>
        <button
          onClick={() => setEditandoPesos(!editandoPesos)}
          className={`px-4 py-2 rounded shadow transition ${editandoPesos ? "bg-red-500" : "bg-blue-600"} text-white`}
        >
          {editandoPesos ? "Cancelar" : "Configurar Pesos"}
        </button>
      </div>

      {editandoPesos && (
        <div className="bg-white p-6 rounded-lg shadow-md mb-8 border-t-4 border-blue-500">
          <h2 className="text-lg font-semibold mb-4 text-blue-800">
            Estrutura de Avaliação
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {tempConfig.map((item, index) => (
              <div
                key={index}
                className="flex gap-2 items-center bg-gray-50 p-2 rounded"
              >
                <input
                  className="border p-2 rounded w-full outline-none text-black"
                  placeholder="Nome (ex: Teste 1)"
                  value={item.nome}
                  onChange={(e) => {
                    const newC = [...tempConfig];
                    newC[index].nome = e.target.value;
                    setTempConfig(newC);
                  }}
                />
                <input
                  type="number"
                  className="border p-2 rounded w-20 text-center text-black"
                  value={item.peso}
                  onChange={(e) => {
                    const newC = [...tempConfig];
                    newC[index].peso = e.target.value;
                    setTempConfig(newC);
                  }}
                />
                <span className="text-gray-500">%</span>
                <button
                  onClick={() =>
                    setTempConfig(tempConfig.filter((_, i) => i !== index))
                  }
                  className="text-red-500 px-2"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
          <div className="mt-4 flex gap-3 border-t pt-4">
            <button
              onClick={() =>
                setTempConfig([...tempConfig, { nome: "", peso: 0 }])
              }
              className="bg-gray-200 px-4 py-2 rounded text-gray-700"
            >
              + Adicionar
            </button>
            <button
              onClick={salvarConfiguracao}
              className="bg-green-600 text-white px-8 py-2 rounded font-bold"
            >
              Gravar Regras
            </button>
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl shadow-lg overflow-x-auto border border-gray-200">
        <table className="w-full text-sm text-left">
          <thead>
            <tr className="bg-gray-800 text-white">
              <th className="p-4">Estudante</th>
              {/* PROTEÇÃO AQUI: Só renderiza se configuracoes for array */}
              {Array.isArray(configuracoes) &&
                configuracoes.map((c) => (
                  <th
                    key={c.id}
                    className="p-4 text-center border-l border-gray-700"
                  >
                    {c.nome} <br />
                    <span className="text-[10px] text-blue-300">{c.peso}%</span>
                  </th>
                ))}
              <th className="p-4 bg-blue-900 text-center border-l border-gray-700">
                M. Freq
              </th>
              <th className="p-4 bg-gray-900 text-center border-l border-gray-700">
                Status
              </th>
              <th className="p-4 bg-orange-700 text-center border-l border-gray-700">
                Exame
              </th>
              <th className="p-4 bg-red-800 text-center border-l border-gray-700">
                Recorrência
              </th>
              <th className="p-4 bg-green-800 text-center border-l border-gray-700">
                Resultado
              </th>
            </tr>
          </thead>
          <tbody>
            {alunos.map((aluno) => (
              <tr key={aluno.id} className="border-b hover:bg-blue-50">
                <td className="p-4 font-bold text-gray-700">{aluno.nome}</td>

                {configuracoes.map((conf) => (
                  <td key={conf.id} className="p-4 text-center border-l">
                    <input
                      type="number"
                      step="0.1"
                      className="w-16 border rounded p-1.5 text-center text-black"
                      defaultValue={
                        aluno.notas?.find((n) => n.configuracaoId === conf.id)
                          ?.valor || ""
                      }
                      onBlur={(e) =>
                        handleSalvarNota(aluno.id, conf.id, e.target.value)
                      }
                    />
                  </td>
                ))}

                <td className="p-4 text-center font-black bg-blue-50 text-blue-900 border-l">
                  {aluno.mf || "0.0"}
                </td>
                <td className="p-4 text-center border-l">
                  <span
                    className={`px-2 py-1 rounded text-[10px] font-bold uppercase ${aluno.situacao === "Admitido" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}
                  >
                    {aluno.situacao || "Pendente"}
                  </span>
                </td>

                {/* Input de Exame já existente */}
                <td className="p-4 text-center bg-orange-50 border-l">
                  <input
                    type="number"
                    disabled={aluno.situacao !== "Admitido"}
                    className="w-16 border rounded p-1.5 text-center bg-white"
                    defaultValue={aluno.notaExame || ""}
                    onBlur={(e) =>
                      handleSalvarNota(aluno.id, null, e.target.value, true)
                    }
                  />
                </td>

                {/* NOVO INPUT: Recorrência */}
                <td className="p-4 text-center bg-red-50 border-l">
                  <input
                    type="number"
                    disabled={
                      aluno.statusFinal !== "Admitido a Rec." &&
                      !aluno.notaRecorrencia
                    }
                    className="w-16 border rounded p-1.5 text-center bg-white"
                    defaultValue={aluno.notaRecorrencia || ""}
                    onBlur={(e) =>
                      handleSalvarNota(aluno.id, "RECORRENCIA", e.target.value)
                    }
                  />
                </td>

                <td
                  className={`p-4 text-center font-bold border-l ${aluno.statusFinal === "Aprovado" ? "text-green-700" : "text-red-600"}`}
                >
                  {aluno.statusFinal || "---"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default PainelNotas;
