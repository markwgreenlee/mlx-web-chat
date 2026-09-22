import type { Conversation } from '../types';
import { useStore } from '../lib/store';
import { MODELS } from '../lib/models';

export function SettingsPanel({ conv }: { conv: Conversation }) {
  const { dispatch } = useStore();
  const s = conv.settings;

  function update(patch: Partial<Conversation['settings']>) {
    dispatch({ type: 'SET_SETTINGS', convId: conv.id, settings: { ...s, ...patch } });
  }

  const knownModel = MODELS.includes(s.model);

  return (
    <div className="settings">
      <label>
        Model
        <select
          value={knownModel ? s.model : '__custom__'}
          onChange={(e) =>
            update({ model: e.target.value === '__custom__' ? '' : e.target.value })
          }
        >
          {MODELS.map((m) => (
            <option key={m} value={m}>{m}</option>
          ))}
          <option value="__custom__">Custom…</option>
        </select>
      </label>
      {!knownModel && (
        <label>
          Custom HF id
          <input
            type="text"
            value={s.model}
            placeholder="org/model-mlx-4bit"
            // Trimmed on entry: ids arrive by paste, and mlx_lm rejects a repo
            // id with surrounding whitespace.
            onChange={(e) => update({ model: e.target.value.trim() })}
          />
        </label>
      )}
      <label>
        System prompt
        <textarea
          value={s.systemPrompt}
          rows={3}
          onChange={(e) => update({ systemPrompt: e.target.value })}
        />
      </label>
      <label>
        Temperature: {s.temperature.toFixed(2)}
        <input
          type="range"
          min={0}
          max={2}
          step={0.05}
          value={s.temperature}
          onChange={(e) => update({ temperature: Number(e.target.value) })}
        />
      </label>
      <label>
        Max tokens
        <input
          type="number"
          min={16}
          max={8192}
          value={s.maxTokens}
          onChange={(e) => update({ maxTokens: Number(e.target.value) })}
        />
      </label>
    </div>
  );
}
