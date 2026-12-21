# Farmácia SUS: acompanhar a troca do Hórus pelo e-SUS AF

O Hórus encerra por volta de 15/12/2026 (Portaria GM/MS 11.585/2026). Este guia diz como ler, dia a dia, quais cidades enviam estoque por qual sistema (`horus` ou `si_bnafar`), quais pararam de enviar e se uma queda parece ser de muitas cidades ao mesmo tempo. **Nada aqui aparece na tela do cidadão.** Todas as consultas são somente leitura; quem as roda em produção é o Julio.

## O que existe

| Modelo | Grão | Para que serve |
| --- | --- | --- |
| `fct_farmacia_sistema_por_dia` | `codigo_uf`, `data_coleta`, `sigla_sistema_origem` | Quantos municípios da UF enviam por cada sistema, uma foto por dia (última coleta estadual do dia). |
| `fct_farmacia_sistema_por_portal_dia` | `portal_slug`, `data_coleta` | Sistema de cada portal pela posição de estoque mais nova conhecida no dia (`horus`, `si_bnafar`, `ambos_sistemas`, `sistema_nao_informado`, `sem_estoque`). |
| `fct_farmacia_alarme_leitura` | `portal_slug`, `data_coleta` | Causa por portal: `coleta_falhou`, `trocou_de_sistema`, `cidade_parou_de_enviar`, `normal` (nessa precedência). |
| `fct_farmacia_alarme_uf` | `codigo_uf`, `data_coleta` | Causa por UF: `coleta_falhou` (todos os portais falharam), `queda_em_grupo` (queda em grupo), `normal`. |

A série começa no primeiro dia em que a coleta estadual (`municipios_por_sistema`) foi gravada em produção; o raw só acumula (`ON CONFLICT DO NOTHING`), então reexecutar não duplica nem perde dias. Se produção só tem um dia, esse dia é o ponto de partida.

Os alarmes são **indício de leitura, não conclusão**: `cidade_parou_de_enviar` não é acusação ao município, e `queda_em_grupo` não afirma a causa; só diz que muitas cidades da UF pararam juntas.

Parâmetros (`elt/transform/dbt_project.yml`): `farmacia_sus_limite_dias_defasagem` (15, a mesma régua da tela), `farmacia_sus_dias_tolerancia_sem_coleta` (3, cobre fim de semana e feriado), `farmacia_sus_limiar_queda_em_grupo` (0,30 = 30 pontos percentuais frente a 7 dias antes) e `farmacia_sus_minimo_portais_queda_em_grupo` (3).

## Consulta do alarme (o que olhar primeiro)

```sql
-- Causa por UF nos últimos 14 dias
select codigo_uf, data_coleta, causa_alarme_uf, total_portais, total_portais_coleta_falhou,
       total_portais_parou_de_enviar, percentual_portais_parou_de_enviar
from analytics.fct_farmacia_alarme_uf
where data_coleta >= current_date - 14
order by codigo_uf, data_coleta desc;

-- Portais com causa diferente de normal no último dia da série
select portal_slug, causa_alarme, dias_sem_enviar_estoque, sistema_atual, sistema_anterior
from analytics.fct_farmacia_alarme_leitura
where data_coleta = (select max(data_coleta) from analytics.fct_farmacia_alarme_leitura)
  and causa_alarme <> 'normal'
order by causa_alarme, portal_slug;
```

Como ler: `coleta_falhou` em todos os portais é problema nosso (coleta ou rede do CI), não do Ministério. `queda_em_grupo` só aparece quando as coletas funcionaram. `trocou_de_sistema` mostra a cidade que passou de `horus` para `si_bnafar` (ou o inverso) em relação ao último sistema definido da série. Dias em `ambos_sistemas`, `sem_estoque` ou `sistema_nao_informado` no meio do caminho não interrompem a troca (`horus`, `ambos_sistemas`, `si_bnafar` conta como troca); passar a `ambos_sistemas` sozinho não conta.

**Atraso da queda em grupo:** `queda_em_grupo` só aparece cerca de 15 dias depois da queda real. A causa `cidade_parou_de_enviar` usa o limite de 15 dias da tela, e só então o salto frente a 7 dias antes entra na conta. Para ver mais cedo, use as consultas 1 e 3.

Quando todos os portais param de gravar coleta (por exemplo, o runner recusado), o alarme continua enxergando: o calendário vai até a data de referência do build (var `farmacia_sus_data_referencia`, padrão a data de hoje) e cada dia além da tolerância vira `coleta_falhou`; a UF inteira cai em `coleta_falhou`.

## As quatro consultas de acompanhamento

Reconstruídas a partir do resultado descrito no epic (o texto original das consultas de 14/12 não foi preservado). **O Julio confere antes de usar.** No `psql`, defina antes `\set codigo_uf ''` e `\set portal_slug ''` (texto vazio = todos) ou o valor desejado entre aspas simples; em cliente com parâmetros, passe texto vazio para todos. Sem cidade fixa.

**1. Municípios por sistema na última coleta de cada UF**

```sql
select codigo_uf, sigla_sistema_origem, total_municipios_no_sistema, total_municipios_uf, data_coleta
from analytics.fct_farmacia_municipios_por_sistema
where (nullif(:'codigo_uf', '') is null or codigo_uf = :'codigo_uf')
order by codigo_uf, sigla_sistema_origem;
```

**2. Última posição de estoque por cidade e sistema**

```sql
select portal_slug,
       lower(trim(sigla_sistema_origem)) as sigla_sistema_origem,
       max(case
             when left(trim(data_posicao_estoque), 10) ~ '^[0-9]{2}/[0-9]{2}/[0-9]{4}$'
             then to_date(left(trim(data_posicao_estoque), 10), 'DD/MM/YYYY')
             when left(trim(data_posicao_estoque), 10) ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
             then left(trim(data_posicao_estoque), 10)::date
           end) as data_posicao_mais_recente,
       count(*) as total_registros
from raw_farmacia_sus.estoque_medicamentos
where (nullif(:'portal_slug', '') is null or portal_slug = :'portal_slug')
group by portal_slug, lower(trim(sigla_sistema_origem))
order by portal_slug, data_posicao_mais_recente desc;
```

A posição vem em ISO (`AAAA-MM-DD`) ou `DD/MM/AAAA` conforme o registro; a consulta converte os dois formatos para data antes do `max()`.

**3. Registros do `si_bnafar` e sua primeira aparição, com a posição mais antiga e a mais nova por cidade**

```sql
with registros as (
  select portal_slug,
         nullif(left(trim(data_coleta), 10), '')::date as data_coleta,
         case
           when left(trim(data_posicao_estoque), 10) ~ '^[0-9]{2}/[0-9]{2}/[0-9]{4}$'
           then to_date(left(trim(data_posicao_estoque), 10), 'DD/MM/YYYY')
           when left(trim(data_posicao_estoque), 10) ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
           then left(trim(data_posicao_estoque), 10)::date
         end as data_posicao_estoque
  from raw_farmacia_sus.estoque_medicamentos
  where lower(trim(sigla_sistema_origem)) = 'si_bnafar'
    and (nullif(:'portal_slug', '') is null or portal_slug = :'portal_slug')
)
select portal_slug,
       min(data_coleta) as primeira_coleta_com_si_bnafar,
       min(data_posicao_estoque) as posicao_mais_antiga,
       max(data_posicao_estoque) as posicao_mais_nova,
       count(*) as total_registros
from registros
group by portal_slug
order by primeira_coleta_com_si_bnafar, portal_slug;
```

Cidade com posição mais antiga bem anterior à primeira coleta tem registro antigo de outro período; isso não é estoque atual, e a tela só usa a posição mais nova da unidade.

**4. Últimas coletas por portal, com erro e dias desde o último sucesso**

```sql
with coletas as (
  select portal_slug,
         lower(trim(status_coleta)) as status_coleta,
         nullif(trim(mensagem_erro), '') as mensagem_erro,
         nullif(trim(data_coleta), '')::timestamptz as data_hora_coleta
  from raw_farmacia_sus.coletas
  where (nullif(:'portal_slug', '') is null or portal_slug = :'portal_slug')
),
ultimo_sucesso as (
  select portal_slug, max(data_hora_coleta) as data_hora_ultimo_sucesso
  from coletas
  where status_coleta = 'sucesso'
  group by portal_slug
)
select distinct on (coletas.portal_slug)
       coletas.portal_slug, coletas.status_coleta, coletas.mensagem_erro, coletas.data_hora_coleta,
       (current_date - ultimo_sucesso.data_hora_ultimo_sucesso::date) as dias_desde_ultimo_sucesso
from coletas
left join ultimo_sucesso on ultimo_sucesso.portal_slug = coletas.portal_slug
order by coletas.portal_slug, coletas.data_hora_coleta desc;
```

Para conferir se a falha do CI chegou ao registro geral (`Connection refused` do runner):

```sql
select portal_slug, coletado_em, resultado, erro_codigo
from raw_coletas.registro_coletas
where fonte = 'farmacia_sus'
order by coletado_em desc
limit 50;
```

## Como repetir depois de 15/12

1. Depois do `dbt run` (CI ou manual autorizado), rode a consulta do alarme acima.
2. Se a UF aparecer `coleta_falhou`, olhe a consulta 4 e o log do CI antes de qualquer conclusão sobre o Ministério.
3. Se aparecer `queda_em_grupo`, confira a consulta 1 (queda de `horus` sem alta de `si_bnafar`) e a consulta 3 (cidades que já migraram).
4. Guarde o resultado em `deferred-work.md` ou no epic, com a data.
