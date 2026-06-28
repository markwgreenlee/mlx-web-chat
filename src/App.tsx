import { useEffect } from 'react';
import { useStore } from './lib/store';
import { newConversation } from './lib/reducer';
import { Sidebar } from './components/Sidebar';
import { ChatView } from './components/ChatView';
import { SettingsPanel } from './components/SettingsPanel';

export default function App() {
  const { state, dispatch } = useStore();

  // Ensure there is always an active conversation.
  useEffect(() => {
    if (!state.activeId) {
      dispatch({ type: 'NEW_CHAT', conversation: newConversation() });
    }
  }, [state.activeId, dispatch]);

  const active = state.conversations.find((c) => c.id === state.activeId) ?? null;

  return (
    <div className="layout">
      <Sidebar />
      {active ? (
        <>
          <ChatView conv={active} />
          <SettingsPanel conv={active} />
        </>
      ) : (
        <main className="chat" />
      )}
    </div>
  );
}
