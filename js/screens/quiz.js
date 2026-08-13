import { h, clear, prefersReducedMotion } from '../lib/dom.js';
import { COPY } from '../copy.js';
import { questionsByIds, TOTAL_QUESTIONS } from '../data/questions.js';
import { ANSWER_SCALE } from '../lib/scoring.js';
import { scaleMark } from '../illo/scenes.js';

const CONFIRM_MS = 240;

export function renderQuiz({ picks, answers, startIndex = 0, onAnswer, onComplete, onExit }) {
  const questions = questionsByIds(picks);
  let index = Math.min(Math.max(startIndex, 0), TOTAL_QUESTIONS - 1);
  let locked = false;

  const counter = h('span', { class: 'quiz-counter' });
  const bar = h('span', { class: 'quiz-bar__fill' });
  const back = h('button', {
    class: 'quiz-back',
    type: 'button',
    'aria-label': COPY.quiz.backHint,
    onclick: () => (index === 0 ? onExit() : go(index - 1, 'back')),
  }, COPY.quiz.back);

  const helpPanel = h('div', { class: 'quiz-help__panel', id: 'quiz-help', hidden: true }, [
    h('h2', { class: 'quiz-help__title' }, COPY.quiz.helpTitle),
    h('p', {}, COPY.quiz.helpLead),
    h('ul', { class: 'quiz-help__examples' }, COPY.quiz.helpExamples.map((line) => h('li', {}, line))),
    h('p', { class: 'quiz-help__foot' }, COPY.quiz.helpFoot),
  ]);
  const help = h('button', {
    class: 'quiz-help__toggle',
    type: 'button',
    'aria-expanded': 'false',
    'aria-controls': 'quiz-help',
    onclick: () => toggleHelp(),
  }, COPY.quiz.helpLabel);

  const stage = h('div', { class: 'quiz-stage' });

  const screen = h('section', { class: 'screen screen--quiz' }, [
    h('header', { class: 'quiz-head' }, [
      back,
      help,
      counter,
      h('span', { class: 'quiz-bar', role: 'presentation' }, bar),
    ]),
    helpPanel,
    stage,
  ]);

  function toggleHelp(force) {
    const open = force ?? helpPanel.hidden;
    helpPanel.hidden = !open;
    help.setAttribute('aria-expanded', open ? 'true' : 'false');
    help.textContent = open ? COPY.quiz.helpClose : COPY.quiz.helpLabel;
  }

  function card(question) {
    const options = ANSWER_SCALE.map((option) =>
      h('button', {
        class: 'answer',
        type: 'button',
        'data-value': option.value,
        'aria-pressed': answers[question.id] === option.value ? 'true' : 'false',
        onclick: () => choose(question, option.value),
      }, [
        h('span', { class: 'answer__mark' }, scaleMark(option.value)),
        h('span', { class: 'answer__label' }, [
          option.label,
          option.gloss ? h('span', { class: 'answer__gloss' }, `（${option.gloss}）`) : null,
        ]),
      ])
    );

    return h('article', { class: 'question' }, [
      h('p', { class: 'question__text' }, question.text),
      h('p', { class: 'question__scale-hint' }, COPY.quiz.scaleHint),
      h('div', { class: 'answer-list' }, options),
    ]);
  }

  function choose(question, value) {
    if (locked) return;
    locked = true;
    answers[question.id] = value;
    onAnswer(question.id, value, index);

    const chosen = stage.querySelector(`.answer[data-value="${value}"]`);
    if (chosen) chosen.classList.add('is-chosen');
    stage.querySelectorAll('.answer').forEach((node) => node.setAttribute('aria-pressed', 'false'));
    if (chosen) chosen.setAttribute('aria-pressed', 'true');

    const wait = prefersReducedMotion() ? 0 : CONFIRM_MS;
    setTimeout(() => {
      locked = false;
      if (index === TOTAL_QUESTIONS - 1) onComplete();
      else go(index + 1, 'forward');
    }, wait);
  }

  function go(next, direction) {
    index = next;
    paint(direction);
  }

  function paint(direction) {
    const question = questions[index];
    counter.textContent = COPY.quiz.progress(index + 1, TOTAL_QUESTIONS);
    bar.style.width = `${((index + 1) / TOTAL_QUESTIONS) * 100}%`;
    back.textContent = COPY.quiz.back;

    clear(stage);
    const node = card(question);
    if (direction && !prefersReducedMotion()) {
      node.classList.add(direction === 'back' ? 'enter-from-left' : 'enter-from-right');
    }
    stage.appendChild(node);
    screen.scrollIntoView({ block: 'start' });
  }

  paint(null);
  return screen;
}
