import { useStore } from '../lib/store';
import { newConversation } from '../lib/reducer';

export function Sidebar() {
  const { state, dispatch } = useStore();
  return (
    <aside className="sidebar">
      <button
        className="btn-new"
        onClick={() => dispatch({ type: 'NEW_CHAT', conversation: newConversation() })}
      >
        + New chat
      </button>
      <ul className="conv-list">
        {state.conversations.map((c) => (
          <li
            key={c.id}
            className={c.id === state.activeId ? 'conv active' : 'conv'}
            onClick={() => dispatch({ type: 'SELECT_CHAT', convId: c.id })}
          >
            <span className="conv-title">{c.title}</span>
            <button
              className="conv-del"
              onClick={(e) => {
                e.stopPropagation();
                dispatch({ type: 'DELETE_CHAT', convId: c.id });
              }}
            >
              ×
            </button>
          </li>
        ))}
      </ul>
    </aside>
  );
}
