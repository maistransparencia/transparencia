# Glossário do Cidadão

Tradução de termos da administração pública para o texto exibido no portal. Usado pelo agente `editor-cidadao`. A coluna "Evitar" lista formulações enganosas. Valores e limites legais **não** ficam aqui: vêm de `seed_constantes_fiscais.csv`.

| Termo técnico | Texto ao cidadão | Evitar |
|---|---|---|
| Empenho | Valor reservado para uma despesa | "Gasto" |
| Liquidação | Serviço ou produto entregue e conferido | |
| Pagamento | Valor efetivamente pago | |
| Saldo pendente | O que foi reservado para o contrato no ano e ainda não foi pago (reservado menos pago, na mesma base). Inclui a parte que ainda não foi entregue, que a Prefeitura não pode pagar antes da entrega | "Dívida", "Saldo devedor", "Falta pagar", "Atrasado", "Valor do contrato" |
| Pago no ano (inclui contas de anos anteriores) | Todo o dinheiro pago ao contrato no ano, inclusive contas reservadas em anos anteriores (restos a pagar). Por isso pode passar do que foi reservado no ano. Usado na newsletter, no bot e na imagem de compartilhamento | "Total pago do contrato", "Pago do reservado" |
| Reservado em anos anteriores | Dinheiro reservado (empenhado) para o contrato em anos anteriores que ainda podia ser pago neste ano (restos a pagar). Aparece quando o contrato não teve reserva nova no ano | "Dívida antiga", "Atrasado" |
| Valor contratado com aditivos | Valor original do contrato mais os aditivos informados pela Prefeitura. É uma soma feita pelo portal, não um campo da fonte | "Valor total pago", "Valor final" |
| Desde o início do contrato | Soma dos anos com dados do contrato no portal até o ano escolhido: reservado (só o empenho de cada ano) e pago (inclusive restos a pagar). Quando parte do valor foi ligada ao contrato pelo fornecedor, é uma estimativa | "Total do contrato", "Valor do contrato" |
| Entregue e não pago | Serviço já entregue e conferido (liquidado) que ainda não foi pago. É uma conta normal, que costuma ser paga depois da conferência | "Atraso", "Calote", "Dívida em atraso" |
| Dotação orçamentária | Verba prevista para uma finalidade neste ano | "Dinheiro disponível" |
| Dotação atualizada | Verba prevista, já com os ajustes feitos no ano | |
| Orçamento autorizado | O limite do que a Prefeitura pode gastar no ano, já com os ajustes (a dotação atualizada). Reservado, entregue e pago são partes dele | "Dinheiro disponível", "Verba livre" |
| Orçamento já pago | Quanto do orçamento autorizado a Prefeitura já pagou no ano, com 1 casa decimal. Fica de fora o que foi pago por contas de anos anteriores (restos a pagar) | "Execução" sem dizer de quê |
| Restos a pagar | Contas de anos anteriores que ainda estão sendo pagas | "Dívida" sem contexto |
| Levada para o ano | Conta de anos anteriores que ainda não foi paga e passou para o ano seguinte. A mesma conta aparece em mais de um ano, então só o valor pago no ano pode ser somado | "Dívida" sem contexto |
| Restos a pagar processados | Já entregues e conferidos: o fornecedor cumpriu a sua parte e falta o pagamento | "Direito adquirido do credor" |
| Restos a pagar não processados | Ainda em andamento: depende de conferência antes do pagamento | "Pendente de liquidação" |
| Dívida da Prefeitura (dívida consolidada líquida) | O que a Prefeitura deve, depois de descontar o dinheiro em caixa e os valores a receber. A lei fixa um limite para essa dívida, em proporção da receita corrente líquida | "Dívida" sem dizer quem deve; "Prefeitura sem dívidas" ou valor com sinal de menos quando a líquida é negativa (dizer "R$ X a mais do que devia") |
| Recursos vinculados (dinheiro com destino obrigatório) | Parte do dinheiro em caixa que só pode ser usada para uma finalidade definida em lei ou em convênio, como saúde, educação ou previdência. O que sobra é o dinheiro de uso livre. Se o destino obrigatório for maior que o caixa, o uso livre aparece negativo: o caixa não cobre todos os compromissos, e isso não quer dizer que houve erro | "Recursos vinculados" sem explicar; dizer que o dinheiro "está bloqueado" ou "desviado" |
| Uso livre (do caixa) | Dinheiro em caixa que a Prefeitura pode usar em qualquer despesa, depois de separar o de destino obrigatório | "Sobra", "folga" |
| Limite de endividamento | Teto fixado pelo Senado para a dívida dos municípios | "Descumpriu" ou "irregular" ao passar do teto |
| Dado a conferir | Quando um número enviado pela Prefeitura ao Tesouro Nacional parece fora do esperado (por exemplo, muito diferente dos períodos vizinhos ou com despesa maior que a receita), mostramos os valores em reais, e não o percentual, até alguém conferir. Não quer dizer que a Prefeitura errou | "Erro da Prefeitura" |
| Divergência entre consultas (SIOPS) | Quando as duas consultas ao governo federal dão números diferentes para o mesmo ano, mostramos o da consulta por ano e os dois valores. Ainda não sabemos o motivo da diferença. O limite para mostrar essa nota é parâmetro do portal, não regra de lei | "Erro do SIOPS", "fraude", "a Prefeitura mentiu" |
| Ano em andamento (parcial), no Fundeb | O ano ainda não terminou: o percentual compara o que já foi pago aos profissionais com o que o Fundeb já repassou, e pode passar de 100% sem que haja erro. O mínimo de 70% vale para o ano inteiro, por isso ainda não dizemos se foi cumprido | "Cumpriu", "descumpriu", "irregular" |
| Dados do ano ainda incompletos (SIOPS) | O sistema do governo federal ainda não tem os dados completos do ano; por isso o portal não mostra os percentuais do ano, e isso não quer dizer que a Prefeitura deixou de gastar com saúde. Critério do portal: ano em andamento com percentual aplicado exatamente zero | "Aguardando envio", "A Prefeitura ainda está enviando" |
| Entidade (filtro da sidebar) | Órgão: parte da Prefeitura com orçamento próprio, como a própria Prefeitura, os fundos municipais e o instituto de previdência | "Entidade", "Perímetro institucional", "Consolidado" |
| LOA (Lei Orçamentária Anual) | Lei que diz quanto a prefeitura pode gastar e quanto espera arrecadar no ano | "Orçamento fixo" |
| FPM | Repasse do governo federal aos municípios | |
| ICMS (cota-parte) | Parte do imposto estadual sobre vendas que o estado repassa ao município | |
| Receita extra-orçamentária | Dinheiro que passa pelo caixa da Prefeitura, mas não faz parte do orçamento, como valores recebidos só para repassar a outros (descontos em folha, por exemplo). Na página de Receitas, o bloco "De onde vem este valor" mostra a origem aproximada (previdência, imposto de renda, empréstimos etc.) | "Receita própria" |
| Receita própria (estimativa do portal) | Parte da arrecadação que não veio de repasses da União nem do Estado. O portal calcula por diferença (total arrecadado menos os repasses); não é um número informado pela Prefeitura | "Receita informada pela Prefeitura" |
| Regularização (entradas fora do orçamento) | Acerto contábil entre contas da prefeitura, registrado como entrada; não indica por si só dinheiro novo | "Dinheiro desviado", "Receita própria" |
| Emenda Pix | Transferência especial de deputado ou senador federal direto ao município, sem destino fixado. Só existe em emenda individual (EC 105/2019) | |
| Emenda programada | Valor que a Prefeitura cadastrou como previsto de uma emenda; pode ainda não ter chegado ao caixa e nunca se soma ao recebido | "Arrecadado", "Recebido" |
| Emenda recebida | O que a União registra ter pago à Prefeitura e aos fundos municipais no ano (arquivo da União) | |
| Receita Corrente Líquida (RCL) | Receita do município nos últimos 12 meses, usada como base para limites da lei | |
| Limite prudencial | Nível de alerta em que a lei já impede novos aumentos de despesa com pessoal | |
| Dispensa de licitação | Compra feita sem concorrência, nos casos que a lei permite | "Compra irregular" |
| Sem licitação própria | Compra em que a Prefeitura não fez a própria licitação: dispensa, inexigibilidade, uso da ata de outro órgão (carona, em que houve disputa, feita pelo outro órgão) ou contrato sem processo informado | "Sem concorrência", "contratação direta" para a soma (na lei, contratação direta é só dispensa e inexigibilidade) |
| Sem processo informado | Contrato registrado sem o número do processo de licitação. Entra em "sem licitação própria" porque não dá para ligá-lo a uma licitação; pode ser falha de registro e não prova que a compra foi feita sem licitação | "Sem licitação", "compra irregular" |
| Adesão a ata (carona) | A Prefeitura usa o preço já disputado na licitação de outro órgão (ata de registro de preços) | "Sem licitação" sem qualificar, "sem concorrência" |
| Fracionamento | Dividir uma compra em partes para ficar abaixo do limite que exige licitação | "Fraude" |
| Potencial alerta de fracionamento | Compras parecidas e frequentes que merecem conferência no processo | "Irregularidade" |
| Aditivo contratual | Mudança em um contrato já assinado (prazo ou valor) | |
| RPPS / CAPREM | Fundo de aposentadoria dos servidores do município. Em legenda ou título, escrever "fundo de aposentadoria dos servidores" e a sigla só como complemento ("Nome (SIGLA)") | RPPS sozinho no título |
| Dívida ativa | Valores que pessoas e empresas devem ao município | |
| Transferência constitucional | Parte de impostos federais e estaduais que a lei manda repassar ao município | "Ajuda" |
| Exercício (no título de um bloco) | "em AAAA": o bloco mostra só o ano escolhido no seletor | "Exercício AAAA" no título da página |
| Dados de AAAA (rótulo do grupo de blocos do ano) | "Dados de AAAA", ou "Dados de AAAA (parcial, jan–nov)" no ano em andamento | "Exercício AAAA" (jargão) |
| Tempo verbal em título com ano | Presente no ano em andamento ("Quem recebe o dinheiro da saúde em AAAA"); passado nos anos fechados ("Quem recebeu o dinheiro da saúde em AAAA")  | Presente em título de ano fechado |
| Série histórica (no título de um bloco) | "(AAAA–AAAA)": o período dos dados mostrados; com um único ano, só o ano | Intervalo fixo no texto |
| Retrato atual | "hoje", com a data em que o portal coletou o dado (rede de leitos e profissionais, Farmácia SUS) | Sugerir que é do ano escolhido |
| Emenda parlamentar | Verba indicada por deputado ou senador para uma obra ou serviço local | |
| Emenda de comissão | Verba indicada por uma comissão do Congresso, não por um parlamentar | |
| Emenda de bancada | Verba indicada pelos parlamentares de um estado em conjunto | |
| Emenda de relator | Tipo que não identificava quem pediu o dinheiro; o STF a julgou inconstitucional ([notícia do STF](https://portal.stf.jus.br/noticias/verNoticiaDetalhe.asp?idConteudo=499330&ori=1)) | |
| Emenda sem execução registrada | O governo federal ainda não começou a gastar; por isso autor e finalidade ainda não aparecem | |
| Parecer / acórdão | Decisão ou opinião formal de órgão de controle (ex.: Tribunal de Contas) | |
| Sem registro de estoque informado | "Não aparece na lista de estoque": ausência na última lista oficial, não prova de falta | "Esgotado", "zerado" |
| Combinação em dose fixa | Remédio misturado com outro no mesmo comprimido | |
| Unidade ativa (farmácia SUS) | Posto ou unidade de saúde que enviou a lista de estoque recentemente | |
| Posição de estoque | A lista de estoque de um dia específico | |
| Lista de estoque | O que as unidades de saúde informaram ter, enviado ao Ministério da Saúde; mostra o que foi informado, não o que há na prateleira hoje | "Estoque disponível", "tem remédio" sem "na lista" |
| Unidade que informou | Unidade de saúde que enviou a lista de estoque mais recente; não quer dizer que tem o remédio procurado | "Unidade com estoque" |
| Quantidade informada | Número que a unidade colocou na lista para aquele remédio | "Em estoque" |
| SUS (Sistema Único de Saúde) | A rede pública e gratuita de saúde do país: postos, hospitais e farmácias mantidos com dinheiro público | |
| Lista oficial de medicamentos do SUS | Relação de remédios que o SUS se compromete a oferecer. Cada município pode ter uma lista complementar | "RENAME" sem explicação |
| Remédio de maior custo (Componente Especializado) | Remédio para doenças específicas ou de tratamento contínuo, entregue pelo estado em farmácia de referência | "Medicamento excepcional", "alto custo" sem contexto |
| Produção do SUS | Atendimentos e internações que as unidades registraram no SUS | |
| Por mil moradores | Para cada 1.000 pessoas que moram no município. Fica dentro do "Ver detalhes", para comparar anos; o topo mostra o número absoluto | |
| Média por mês | Total de atendimentos (ou de internações) dividido pelos meses que a fonte já trouxe no ano, com o período dito na tela | |
| Leito do SUS | Cama de hospital ou posto que atende pelo SUS, segundo o cadastro nacional de estabelecimentos de saúde | |
| Internação | Entrada de uma pessoa no hospital para ficar mais de um dia, paga pelo SUS | |
| Atendimentos e internações feitos na cidade | O que o SUS registrou e pagou em estabelecimentos da cidade. Quem mora aqui e se trata em outra cidade não entra na conta daqui, e cidades que atendem gente de fora aparecem com números maiores | |
| Para fiscalizar | Parte da página para quem quer conferir contrato por contrato, fornecedor por fornecedor e emenda por emenda; vem recolhida, com um resumo à vista | |
| Lote (de remédio) | Remessa de um mesmo remédio com a mesma data de validade | "Lote irregular", "lote vencido" sem dizer que consta com saldo na lista |
| Remédio só com lote vencido | "Na lista de estoque, todos os lotes dele estão com a validade vencida" | "Remédio vencido", "sem estoque", "irregular" |
| Ideb | Nota de 0 a 10 que o governo federal dá às escolas, combinando o que os alunos aprendem nas provas e quantos são aprovados. É medida de dois em dois anos | "Ciclo oficial", "troféu cívico" |
| Saeb | Prova nacional que mede o que os alunos aprendem em português e matemática. Entra no cálculo do Ideb | |
| FUNDEB | Fundo federal que ajuda a pagar a educação básica: reúne impostos e devolve aos municípios conforme o número de alunos | "Verba da educação" sem dizer a origem |
| PNAE | Programa federal que manda dinheiro para a merenda escolar | |
| PNATE | Programa federal que manda dinheiro para o transporte escolar | |
| Fundo Municipal de Educação | Caixa específico da educação no município, que recebe os repasses federais e estaduais e parte da Prefeitura | "Fundo de Educação" |
| Empenho líquido | Valor reservado depois de descontar os cancelamentos feitos no ano | "Empenhado bruto" |
| SIOPE | Sistema do governo federal em que a Prefeitura informa o que aplica em educação. O portal mostra o número como o governo federal o publicou, sem recalcular | "Conferido pelo portal", "auditado" |
| FNDE | Órgão do governo federal que cuida do dinheiro da educação e publica os dados do SIOPE. Na tela, preferir "governo federal" | |
| EJA (Educação de Jovens e Adultos) | Escola para quem não estudou na idade certa e quer concluir o ensino fundamental ou médio | |
| MDE (manutenção e desenvolvimento do ensino) | Gastos da Prefeitura com escolas, professores, material e transporte escolar. A lei manda aplicar um mínimo da receita de impostos nisso | "Gasto com educação" sem dizer que é o mínimo exigido |
| Valor indicado (emenda) | Quanto o autor da emenda indicou para a cidade. Não é o que já foi pago | "Valor recebido", "valor repassado" |
| Repasse direto à Prefeitura (transferência especial estadual) | O Estado envia o dinheiro direto ao caixa da Prefeitura. A versão federal chama-se Emenda Pix | Misturar com a Emenda Pix federal |
| Finalidade definida | O Estado repassa à Prefeitura para um uso combinado de antemão | |
| Fundo a fundo | O dinheiro vai do fundo do Estado para o fundo do município (saúde, assistência) | |
| Cadastro da Prefeitura | A lista de emendas que a própria Prefeitura registra no seu sistema. É diferente da lista do Estado e pode ter datas diferentes. Não constar nela não significa que o dinheiro não chegou | "Omissão", "não declarou" |
| Posição do relatório (execução do Estado) | Mês e ano a que o relatório do Estado se refere. O que aconteceu depois dessa data não aparece | "Estado não pagou" a partir de valor zerado |
| O Estado gasta direto (execução direta) | O próprio Estado faz a obra ou a compra; o dinheiro não passa pela Prefeitura | "Executa" sem explicar |
| Organização da sociedade civil | Entidade privada sem fins lucrativos que recebe o dinheiro da emenda, não a Prefeitura | "OSC" sem explicar |
| Outras transferências dos Estados | Linha da receita da Prefeitura que reúne dinheiro enviado pelo Estado fora das cotas fixas. Inclui emendas, mas também outras transferências, então não prova sozinha que uma emenda chegou | "Receita da emenda" |
| Pago pelo Estado (emenda) | O que o Estado informa já ter pago no relatório de execução, até o mês indicado. É diferente do valor indicado e do que a Prefeitura registrou | "Repassado", "recebido" |
| Ainda não aparece na receita | O Estado informa ter pago mais do que a Prefeitura registrou em receita. É diferença calculada pelo portal, e os dois sistemas podem ter datas de corte diferentes | "Omissão", "desvio", "irregular" |
| Verificado em (data da fonte) | Dia em que o portal foi buscar os dados na fonte. Não diz quando a Prefeitura publicou ou atualizou o número, nem se ele é recente | "Atualizado em", "dado recente" |
| Coleta | Ida do portal à fonte oficial para trazer os dados. O portal confere a data em que isso aconteceu, não o conteúdo | "Extração", "ETL", "sincronização" |
| Não conseguimos verificar esta fonte desde | A última ida do portal à fonte passou do prazo previsto. Os números mostrados podem não ser os mais novos da fonte | "Fonte fora do ar", "dado desatualizado" |
| Não acompanhamos a data de atualização | O portal ainda não registra quando busca esta fonte. O número vale, mas não dá para dizer até quando está em dia; não quer dizer que a fonte esteja atrasada | "Sem dados", "fonte quebrada", "atrasada", "desatualizada" |
| Lacuna conhecida | Limite que o portal já sabe que tem, dito de forma simples (por exemplo: "dados anteriores a um ano não foram importados"). Vem do catálogo de lacunas, não é escrita na tela | "Falha", "erro do portal" |
| Depositou no fundo | O Governo Federal passou o dinheiro para a conta do fundo municipal | "Repasse efetivado" |
| Gasto identificado como desta emenda | Despesa cuja descrição cita a emenda | "Vinculada" |
| Plano de trabalho | Documento em que a Prefeitura diz como e quando vai usar o dinheiro da emenda | "Cronograma físico-financeiro" |
| Fundo Municipal de Saúde / de Assistência Social | Caixa específico da área, que recebe os repasses federais e estaduais | "Fundo" sem a área |
| Posição em [data] | Saldo ou situação no último dia do mês indicado | "Atualizado" sem data |
| Pago a empresas e entidades da cidade | Dinheiro da emenda federal pago a empresas, associações e outras entidades da cidade, não à Prefeitura nem aos fundos | "Desviado", "terceirizado", "aplicado por outros" |
| Não informado por município | A emenda atende vários municípios e a União não separa quanto cabe a cada cidade; só o pagamento aparece por município | "Zero", "sem valor" |
| Quem recebeu (favorecido) | Empresa, entidade ou órgão que recebeu o dinheiro da emenda; no portal, só pessoa jurídica | "Favorecido" sem explicação, "beneficiário" |
| Repasse (emenda) | Um pagamento de uma emenda a quem recebeu na cidade; a contagem é emenda × quem recebeu | "Transferência" sem contexto |
| Ano da emenda | Ano em que a emenda foi criada, não o do pagamento | "Ano do pagamento" |
| Recebido (emendas federais) | O que entrou nas contas da Prefeitura e dos fundos municipais: soma dos pagamentos feitos a quem recebeu na cidade, no mês em que o dinheiro foi pago, mesmo anos depois da emenda. Vem de outro registro e não se soma ao pago segundo a União | "Gasto", "total da emenda" |
| Pago segundo a União (emendas federais) | Soma que a União registra como paga na emenda inteira, de todos os anos. Usa outro critério do recebido, pode ser R$ 0,00 mesmo quando a cidade já recebeu, só aparece depois da execução e não se soma ao recebido | "Gasto", "total do ano", "total da emenda" |
| Posição no estado (Ideb) | Lugar da cidade na nota do Ideb entre os municípios do estado, escrito por extenso ("1º entre 92 municípios do estado no Ideb") | "Ranking de qualidade" |
| Ciclo anterior (Ideb) | A medição do Ideb de dois anos antes, usada para dizer se a nota subiu ou caiu | "Ano anterior", porque o Ideb sai a cada dois anos |
| Autor da emenda | Parlamentar, bancada ou comissão que indicou a emenda. Não é quem recebeu o dinheiro | "Beneficiário", "responsável pelo gasto" |
| Finalidade da emenda | O uso previsto para o dinheiro da emenda, segundo o registro da União (a ação orçamentária). Este site mostra o registro e não confere se o dinheiro foi gasto nela | "Desvio", "gasto irregular" |
| Valor combinado (convênio ou parceria) | Valor acertado no convênio ou na parceria ligado à emenda (termo técnico: valor pactuado). Não é o que a cidade recebeu e não se soma ao recebido | "Valor recebido", "gasto" |
| Quem recebeu das emendas federais (saúde) | Empresas e entidades que receberam dinheiro de emendas federais da função Saúde, segundo o Portal da Transparência da União. Não é o total que a saúde pagou | "Gasto da saúde", "total pago" |
| Empresário individual | Empresa de uma só pessoa; aparece só pelo rótulo e pelo CNPJ, porque o nome costuma ser o da pessoa | Nome ou CPF da pessoa |
| Quem recebeu (nome não exibido) | Favorecido cujo nome o portal não exibe por poder conter dado pessoal; o CNPJ continua visível | "Oculto", "suspeito" |
| Gasto com pessoal sobre a receita (RGF) | Quanto da receita a Prefeitura gastou com pessoal nos últimos 12 meses, segundo o Relatório de Gestão Fiscal (RGF) que ela mesma enviou ao Tesouro Nacional; é o número oficial, não calculado pelo portal. O limite legal vem ao lado | "Folha", "Estourou" sem o limite ao lado |
| Folha de pagamento | Soma dos proventos brutos pagos aos servidores no ano, segundo o portal da Prefeitura. Não é a conta do limite da lei, que usa 12 meses e inclui encargos do empregador | "Gasto com pessoal" para o mesmo número |
| Vínculo reclassificado | Servidor cujo vínculo aparece no portal da Prefeitura diferente da função que exerce (por exemplo, cargo em comissão cadastrado em outra categoria). É problema de cadastro, não indica irregularidade | "Irregular", "fraude" |
| Tesouro Nacional (Siconfi) | Órgão federal que recebe os relatórios fiscais que cada Prefeitura envia. O portal mostra os números como foram enviados | "Auditado", "conferido" |
| RGF (Relatório de Gestão Fiscal) | Relatório que a Prefeitura envia ao Tesouro Nacional sobre gasto com pessoal e dívida | RGF sem explicar |
| SIOPS | Sistema do governo federal em que a Prefeitura informa quanto aplica em saúde. O portal mostra o número como o governo federal o publicou | "Conferido pelo portal", "auditado" |
| Sem dado neste ano | A cidade ainda não enviou o relatório deste ano ao Tesouro Nacional; não quer dizer que não haja gasto | "Sem dados" solto |
| Em breve (menu) | Seção cujo dado só vem do portal da Prefeitura, que ainda não está neste site | "Indisponível", "Sem dados" |
| Coletado, sem período | A fonte foi buscada, mas não diz até que mês vão os dados | "Ainda não disponível" |
| PNCP (Portal Nacional de Contratações Públicas) | Site do governo federal onde as Prefeituras publicam as suas compras e licitações. O portal mostra o que a Prefeitura declarou e não confere | "Auditado", "conferido" |
| Homologada (compra) | Compra cujo resultado foi aprovado oficialmente pela Prefeitura | "Paga", "concluída" |
| Registro de preços | Compra que fixa o preço de itens para a Prefeitura comprar aos poucos ao longo de um período. O valor homologado não é o que foi gasto, por isso não se calcula economia | "Contrato fechado" |
| Inexigibilidade | Contratação direta, sem disputa, porque só um fornecedor atende (a lei prevê o caso). Não tem fase de propostas, então aparece a data de publicação | "Sem licitação irregular", "dispensada" |
| Economia obtida | Diferença entre o valor estimado e o homologado, só quando a compra foi homologada e tem os dois valores. Não aparece em registro de preços | "Dinheiro poupado" sem os dois valores |
| Abertura das propostas / Publicado em | Abertura das propostas é quando começa a disputa. Dispensas e inexigibilidades não têm disputa, então mostramos a data em que a compra foi publicada | Uma data de publicação sob o rótulo "Abertura" |
| Valor estimado somado | Soma do valor estimado das compras que aparecem com os filtros escolhidos. Não é o que a Prefeitura gastou | "Total gasto" |
| Modalidade não informada | Compra cuja modalidade a Prefeitura não registrou no PNCP. Não é irregularidade, é campo em branco na fonte | "Compra sem licitação", "irregular" |
| ComprasGov | Sistema de compras do governo federal, onde parte das Prefeituras publica as suas compras (que chegam ao PNCP). Nas cidades sem portal próprio, o portal mostra só as compras publicadas por ele, então a lista pode estar incompleta | "Todas as compras da Prefeitura", "a Prefeitura não comprou" |
| Compra publicada no ComprasGov | Compra que a Prefeitura ou um órgão municipal registrou no ComprasGov. Compras feitas em outras plataformas (Licitanet, BLL, Portal de Compras Públicas) não aparecem, então o número pode ser menor que o real | "Total de compras da Prefeitura" |
| Instituto de aposentadoria | Fundo que paga aposentadorias e pensões dos servidores efetivos da cidade (regime próprio de previdência, RPPS). Quem não tem instituto próprio contribui para o INSS | "Fundo de previdência" sem explicar, "Autarquia" |
| Aporte atuarial | Dinheiro extra que a Prefeitura repassa ao instituto para cobrir o que falta para pagar as aposentadorias futuras. No portal, o valor "reservado" é o que a Prefeitura previu no orçamento para o aporte e já empenhou (elemento 97), não a dotação; ele é o ponto de partida e não substitui o cálculo atuarial do instituto. "Repassado" é o que foi pago. Falta repassar = reservado menos repassado | "Rombo", "Déficit" como fato; "Elemento 97", "exigido", "pedido", "quitado", "devido", "o cálculo pede" |
| Cota patronal | A parte da contribuição que a Prefeitura paga ao instituto como empregadora, além do que os servidores descontam | "Retenção", "Calote", "Elemento 71" |
| Acordo de parcelamento (CADPREV) | Acordo em que a Prefeitura se comprometeu a pagar em parcelas valores que devia ao instituto. Fica registrado no CADPREV, do Ministério da Previdência | "Confissão de dívida" sem explicar, "Dívida em atraso" |
| Liquidado (repasse ao instituto) | Valor que a Prefeitura já conferiu como devido ao instituto, mesmo que ainda não tenha pago. Quando ainda não foi pago, é motivo para perguntar, não prova de atraso | "Atraso", "Retenção" |
| Estimativa (selo) | Selo do percentual de aporte repassado na Previdência: o número deriva do valor que a Prefeitura reservou no orçamento, não do cálculo atuarial do instituto. A nota ao lado diz isso | "Previsão atuarial", "Déficit" |
| Repassado / falta repassar | "Repassado" é o aporte atuarial que a Prefeitura pagou ao instituto no ano; "falta repassar" é o reservado menos o repassado. Vale o mesmo termo na Resposta, na barra e na nota | "Quitado", "Devido", "Em atraso" |
| Alerta do Radar: aporte ao instituto abaixo do reservado | Indício de que o repasse do aporte atuarial ficou abaixo do que a Prefeitura reservou no orçamento (valor empenhado, não a dotação). No ano em andamento o texto diz "até agora", e o pagamento pode ocorrer depois. Título "Aporte ao instituto abaixo do reservado", valor esperado "Reservado no orçamento", selo "Reservado x repassado", ação "Conferir o repasse do aporte" | "Inadimplência no aporte", "Aporte exigido", "Meta atuarial", "Auditar", "Quitou", "Déficit de recolhimento" |
| Aviso do Radar | Valor das contas da Prefeitura que fugiu do padrão da própria cidade ao longo dos anos. É um indício para o cidadão conferir, não uma acusação nem prova de erro. Níveis: "Atenção especial", "Atenção", "Acompanhamento". Mais avisos não quer dizer gestão pior | "Alerta", "Anomalia", "Desvio", "Ocorrência", "Irregularidade" |
| Indício a conferir | Texto que acompanha um aviso: diz o que o dado mostra e que vale conferir na fonte oficial, sem concluir | "Comprovado", "Descumprimento", "Auditar", "Audite as contas" |
| Critério do Radar | Limite que o próprio Radar usa para avisar (por exemplo, mais de 30% das despesas em itens genéricos). Não é lei, e a tela diz isso | "Limite legal", "Teto da lei" (quando não for lei) |
| Nenhum aviso | Resultado de um ano em que o Radar não achou valor fora do padrão. Vem com a nota de que isso não garante que as contas estão corretas | "Plena conformidade", "Contas em ordem", "Sem irregularidades" |
| Repasse ao instituto a conferir | Contribuições que a Prefeitura já reconheceu como devidas ao instituto de previdência (liquidadas) e que ainda não aparecem como pagas. O pagamento pode ocorrer depois | "Retenção de contribuição", "Calote", "Não repassadas tempestivamente" |
| Lista de estoque | O que cada unidade de saúde informou ao Ministério da Saúde. O remédio que não aparece pode não ter sido informado | "Estoque disponível", "Remédio em falta" |
| Unidade que informou | Unidade de saúde que enviou a lista de estoque dentro do prazo da última coleta | "Unidade com estoque", "Unidade ativa" |

## Como acrescentar um termo
1. Definir o texto ao cidadão em até uma frase, sem sigla não explicada.
2. Listar a formulação enganosa a evitar.
3. Se o termo envolve limite legal, referenciar a chave em `seed_constantes_fiscais.csv`; não copiar o valor.
| Obra "não iniciada" (cadastrada) | Obra que consta no cadastro do ObrasGov.br, mas ainda não começou. Em toda a página e na home aparece como "Não iniciada" (plural "Não iniciadas" nos filtros e na barra) | "Obra parada", "Abandonada", "Cadastrada" (como nome da situação) |
| Obra "parada" (paralisada) | Obra que a Prefeitura registrou como paralisada no ObrasGov.br. É motivo para perguntar, não prova de erro | "Abandonada", "Irregular", "Desvio" |
| Avanço físico | Quanto da obra já está feita, em %, como a Prefeitura informou no ObrasGov.br. O portal não mede. A média da cidade inclui obras em andamento, paradas e concluídas | "Avanço real", "Obra X% pronta" (como fato medido) |
| Valor previsto da obra | Quanto a Prefeitura informou que a obra deve custar. Não é o que já foi pago | "Gasto", "Custo da obra" |
| Contribui para o instituto | Servidor cujo desconto de aposentadoria vai para o fundo da Prefeitura (regime próprio), não para o INSS. O número é uma contagem do portal, a partir do regime que a folha de pagamento registra, num único mês. Não mostra se o fundo consegue pagar as aposentadorias | "Segurado", "base de contribuição", "ativos"; razão por aposentado |
| Recebido (emendas federais) | Dinheiro de emendas que a Prefeitura e os fundos municipais receberam no ano escolhido, pela data do pagamento, mesmo que a emenda seja de anos antes. Receber não é o mesmo que gastar | "Gasto com emendas", "Verba liberada" |
| Pago pela União (emendas federais) | O que o registro da emenda na União diz ter pago, somando todos os anos de cada emenda. É outro critério e não se soma ao recebido: pode ser R$ 0,00 mesmo com dinheiro já recebido | "Total de emendas", somar com o recebido |
| Emenda de repasse direto | Emenda individual em que o dinheiro vai direto para a Prefeitura, sem destino fixado em lei. A Prefeitura informa o uso depois, no plano de trabalho | "Emenda Pix", "dinheiro sem controle" |
