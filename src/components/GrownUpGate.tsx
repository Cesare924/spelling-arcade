// Grown-up check before anything leaves the app (links to websites).
// Always on, even when the PIN is turned off, as app stores require for kids' apps.
import { useEffect, useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Linking, Modal, Platform, Pressable, Text, View } from 'react-native';
import { useApp } from '../store/AppContext.tsx';
import { Btn, H, P, Field, Row, useLook } from './ui.tsx';

// Quick for a grown-up: adding two numbers, like 24 + 15.
function question() {
  const a = 11 + Math.floor(Math.random() * 19), b = 11 + Math.floor(Math.random() * 9);
  return { text: `What is ${a} + ${b}?`, answer: a + b };
}

export function GrownUpGate({ url, onClose }: { url: string | null; onClose: () => void }) {
  const { toast } = useApp();
  const { c } = useLook();
  const [q, setQ] = useState(question);
  const [ans, setAns] = useState('');
  const [wrong, setWrong] = useState(0);
  useEffect(() => { if (url) { setQ(question()); setAns(''); setWrong(0); } }, [url]);

  // The answer is checked as soon as enough digits are typed. The iPhone number pad has
  // no Done key and can cover the buttons, which made this look frozen.
  function type(t: string) {
    const v = t.replace(/\D/g, '').slice(0, 3); setAns(v);
    if (v.length >= String(q.answer).length) check(v);
  }
  function check(v = ans) {
    if (+v.trim() !== q.answer) {
      const n = wrong + 1; setWrong(n); setAns('');
      if (n >= 3) { Keyboard.dismiss(); toast('Ask a grown-up for help 🙂'); onClose(); return; }
      setQ(question()); return;
    }
    const target = url; Keyboard.dismiss(); onClose();
    // Open the browser only after this pop-up has finished closing. Leaving the app while
    // it was still closing could leave an invisible layer that blocked every tap.
    setTimeout(() => { if (target) Linking.openURL(target).catch(() => toast("Couldn't open the browser")); }, 450);
  }

  return (
    <Modal visible={!!url} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
      <Pressable onPress={Keyboard.dismiss} accessible={false} style={{ flex: 1, backgroundColor: 'rgba(15,10,40,.6)', justifyContent: 'center', padding: 22 }}>
        <Pressable onPress={Keyboard.dismiss} accessible={false} style={{ backgroundColor: c.card, borderRadius: 22, padding: 20, gap: 12 }}>
          <H>Grown-ups only 🔒</H>
          <P>This opens a website outside the app. Please answer to continue.</P>
          <Text style={{ fontSize: 24, fontWeight: '900', color: c.ink, textAlign: 'center' }}>{q.text}</Text>
          <Field value={ans} onChangeText={type} keyboardType="number-pad" placeholder="Answer" onSubmitEditing={() => check()} maxLength={3}
            accessibilityLabel="Answer" style={{ textAlign: 'center', fontSize: 22 }} autoFocus />
          {wrong > 0 && <P small style={{ color: c.bad }}>Not quite. Here's a new one.</P>}
          <Row>
            <Btn kind="ghost" label="Cancel" onPress={() => { Keyboard.dismiss(); onClose(); }} style={{ flex: 1 }} />
            <Btn label="Continue" onPress={() => check()} disabled={!ans.trim()} style={{ flex: 1 }} />
          </Row>
        </Pressable>
      </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}
