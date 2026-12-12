<script lang="ts">
  import { onMount } from "svelte";
  import { questions, type DecisionMap, type Question } from "./decisions";

  let decisions = $state<DecisionMap>({});
  let status = $state("Загрузка ответов…");
  let onlyOpen = $state(false);
  let opened = $state<Record<string, boolean>>({});
  let saveTimer: ReturnType<typeof setTimeout> | undefined;
  const groups = [...new Set(questions.map(question => question.group))];
  const decided = $derived(questions.filter(question => decisions[question.id]?.choice).length);

  onMount(() => {
    void fetch("/api/decisions").then(response => response.ok ? response.json() : Promise.reject(new Error(String(response.status)))).then(value => { decisions = value; status = "Ответы загружены."; }).catch(() => status = "Не удалось прочитать docs/ui-decisions.json. Перезапустите демо и обновите страницу.");
    return () => clearTimeout(saveTimer);
  });

  function update(question: Question, change: { choice?: string; note?: string }) {
    decisions[question.id] = { ...decisions[question.id], ...change, updated: new Date().toISOString() };
    status = "Сохранение…";
    clearTimeout(saveTimer);
    saveTimer = setTimeout(save, 400);
  }

  async function save() {
    try {
      const response = await fetch("/api/decisions", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify($state.snapshot(decisions)) });
      if (!response.ok) throw new Error(await response.text());
      status = `Сохранено в docs/ui-decisions.json, ${new Date().toLocaleTimeString("ru")}.`;
    } catch (error) {
      status = `Не удалось сохранить: ${error instanceof Error ? error.message : error}. Изменения остались на странице; нажмите любой вариант ещё раз.`;
    }
  }

  const visible = (group: string) => questions.filter(question => question.group === group && (!onlyOpen || !decisions[question.id]?.choice));
</script>

<section class="decisions">
  <div class="decision-bar">
    <strong>Решено {decided} из {questions.length}</strong>
    <progress max={questions.length} value={decided}></progress>
    <label><input type="checkbox" bind:checked={onlyOpen} /> Только нерешённые</label>
    <span class="decision-status" role="status">{status}</span>
  </div>
  <p class="note">Для каждого вопроса выберите вариант и при необходимости напишите заметку. Примеры живые: в них можно нажимать. Ответы сразу сохраняются в файл docs/ui-decisions.json в karatala-ts. Нажмите на заголовок, чтобы показать примеры.</p>
  {#each groups as group}
    {@const items = visible(group)}
    {#if items.length}
      <h2 class="decision-group">{group}</h2>
      {#each items as question (question.id)}
        {@const decision = decisions[question.id] ?? {}}
        <article class="decision" class:is-done={!!decision.choice}>
          <button type="button" class="decision-title" aria-expanded={!!opened[question.id]} onclick={() => opened[question.id] = !opened[question.id]}>
            <span>{decision.choice ? "✅" : "○"}</span><strong>{question.title}</strong>
          </button>
          <p>{question.detail}</p>
          {#if opened[question.id] && question.frames.length}
            <div class="decision-frames" style:grid-template-columns={`repeat(${Math.min(question.frames.length, 2)}, minmax(0, 1fr))`}>
              {#each question.frames as frame}
                <figure><figcaption>{frame.title} · <a href={frame.src} target="_blank" rel="noopener">открыть отдельно ↗</a></figcaption><iframe title={frame.title} src={frame.src} style:height={`${frame.height}px`}></iframe></figure>
              {/each}
            </div>
          {/if}
          <div class="decision-options" role="radiogroup" aria-label={question.title}>
            {#each question.options as option}
              <label class:is-selected={decision.choice === option.value}><input type="radio" name={question.id} value={option.value} checked={decision.choice === option.value} onchange={() => update(question, { choice: option.value })} />{option.label}</label>
            {/each}
          </div>
          <textarea rows="2" placeholder="Заметка: что поправить, что откуда взять" value={decision.note ?? ""} oninput={event => update(question, { note: event.currentTarget.value })}></textarea>
        </article>
      {/each}
    {/if}
  {/each}
</section>

<style>
  .decisions { margin-top: 20px; display: grid; gap: 14px; }
  .decision-bar { position: sticky; top: 0; z-index: 2; display: grid; grid-template-columns: auto 200px auto minmax(0, 1fr); align-items: center; gap: 16px; padding: 12px 16px; background: #1d2129; border-radius: 6px; font-size: 13px; }
  .decision-status { min-height: 1.4em; color: #aab3c3; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .decision-group { margin: 22px 0 0; font-size: 16px; color: #9ebfff; font-weight: 600; }
  .decision { background: #20252e; border-radius: 8px; padding: 14px 18px; display: grid; gap: 10px; }
  .decision.is-done { background: #1e2a26; }
  .decision p { margin: 0; color: #aab3c3; font-size: 13px; line-height: 1.5; }
  .decision-title { display: flex; gap: 10px; align-items: center; padding: 0; border: 0; background: none; color: #e6e9ef; font: inherit; font-size: 15px; text-align: left; cursor: pointer; }
  .decision-frames { display: grid; gap: 14px; }
  .decision-frames figure { margin: 0; min-width: 0; }
  .decision-frames figcaption { font-size: 12px; color: #a3acc0; margin-bottom: 6px; }
  .decision-options { display: flex; flex-wrap: wrap; gap: 8px; }
  .decision-options label { display: flex; gap: 6px; align-items: center; padding: 6px 10px; border-radius: 5px; background: #2a303b; font-size: 13px; cursor: pointer; }
  .decision-options label.is-selected { background: #2f4f7a; color: #fff; }
  textarea { width: 100%; resize: vertical; padding: 8px; border: 0; border-radius: 5px; background: #12151b; color: inherit; font: inherit; font-size: 13px; }
  @media (max-width: 1100px) { .decision-frames { grid-template-columns: 1fr !important; } .decision-bar { grid-template-columns: 1fr 1fr; } }
</style>
