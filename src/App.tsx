import { useStore } from './lib/store';
import { Sidebar } from './components/Sidebar';
import { ChatView } from './components/ChatView';
import { SettingsPanel } from './components/SettingsPanel';

export default function App() {
  const { state } = useStore();

  // The store guarantees an initial conversation on first load. If the user
  // deletes every conversation, the empty state below is shown and they can
  // start a new one from the sidebar.
  const active = state.conversations.find((c) => c.id === state.activeId) ?? null;

  return (
    <div className="layout">
      <Sidebar />
      {active ? (
        <>
          <ChatView key={active.id} conv={active} />
          <SettingsPanel conv={active} />
        </>
      ) : (
        <main className="chat" />
      )}
    </div>
  );
}
