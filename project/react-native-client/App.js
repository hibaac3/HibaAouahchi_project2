/**
 * App.js — Darija Translator React Native App
 *
 * Features:
 *  - Translate English text to Moroccan Arabic Dialect (Darija)
 *  - HTTP Basic Auth against the Jakarta REST endpoint
 *  - Copy result to clipboard (expo-clipboard)
 *  - Text-to-speech read aloud (expo-speech)
 *  - Settings screen to configure API URL / credentials
 */

import React, { useState, useCallback } from 'react';
import {
  StyleSheet, Text, View, TextInput, TouchableOpacity,
  ActivityIndicator, ScrollView, Alert, Platform,
  KeyboardAvoidingView, StatusBar,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import * as Speech    from 'expo-speech';

// ─── Configuration (edit these or use the Settings screen) ───────────────────
const DEFAULT_CONFIG = {
  apiUrl:   'http://10.0.2.2:8080/translator-service/api/translate', // 10.0.2.2 = Android emulator localhost
  username: 'translator',
  password: 'Darija@2025',
};

// ─── Color palette ────────────────────────────────────────────────────────────
const COLORS = {
  primary:   '#1a73e8',
  primaryD:  '#1558b0',
  accent:    '#c5221f',
  bg:        '#f8f9fa',
  card:      '#ffffff',
  border:    '#dadce0',
  text:      '#202124',
  muted:     '#5f6368',
  success:   '#34a853',
  error:     '#ea4335',
};

export default function App() {
  const [screen, setScreen]   = useState('translator');  // 'translator' | 'settings'
  const [config, setConfig]   = useState(DEFAULT_CONFIG);
  const [inputText, setInput] = useState('');
  const [result, setResult]   = useState(null);
  const [loading, setLoading] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  // ─── Translation ────────────────────────────────────────────────────────────
  const handleTranslate = useCallback(async () => {
    const text = inputText.trim();
    if (!text) { Alert.alert('Input required', 'Please enter text to translate.'); return; }

    setLoading(true);
    setResult(null);

    try {
      const basicAuth = btoa(`${config.username}:${config.password}`);
      const response  = await fetch(config.apiUrl, {
        method:  'POST',
        headers: {
          'Content-Type':  'application/json',
          'Authorization': `Basic ${basicAuth}`,
          'Accept':        'application/json',
        },
        body: JSON.stringify({ text }),
      });

      const data = await response.json();

      if (response.status === 401) {
        Alert.alert('Authentication Error', 'Invalid credentials. Go to Settings to update them.');
        return;
      }
      if (!response.ok) {
        Alert.alert('Translation Error', data.error || 'Unknown server error');
        return;
      }

      setResult(data);
    } catch (err) {
      Alert.alert('Network Error', 'Cannot reach the server. Is it running?\n\n' + err.message);
    } finally {
      setLoading(false);
    }
  }, [inputText, config]);

  // ─── Copy ────────────────────────────────────────────────────────────────────
  const handleCopy = useCallback(async () => {
    if (!result?.translatedText) return;
    await Clipboard.setStringAsync(result.translatedText);
    Alert.alert('Copied', 'Translation copied to clipboard.');
  }, [result]);

  // ─── Read Aloud ──────────────────────────────────────────────────────────────
  const handleSpeak = useCallback(async () => {
    if (!result?.translatedText) return;

    if (speaking) {
      await Speech.stop();
      setSpeaking(false);
      return;
    }

    setSpeaking(true);
    await Speech.speak(result.translatedText, {
      language:  'ar-MA',
      rate:       0.9,
      onDone:    () => setSpeaking(false),
      onError:   () => setSpeaking(false),
      onStopped: () => setSpeaking(false),
    });
  }, [result, speaking]);

  // ─── Settings screen ──────────────────────────────────────────────────────────
  if (screen === 'settings') {
    return (
      <SettingsScreen
        config={config}
        onSave={(c) => { setConfig(c); setScreen('translator'); }}
        onBack={() => setScreen('translator')}
      />
    );
  }

  // ─── Main translator screen ───────────────────────────────────────────────────
  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <StatusBar barStyle="light-content" backgroundColor={COLORS.primary} />
      <View style={styles.header}>
        <Text style={styles.headerTitle}>🌍 Darija Translator</Text>
        <TouchableOpacity onPress={() => setScreen('settings')}>
          <Text style={styles.headerAction}>⚙️</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.container} contentContainerStyle={styles.content}
                  keyboardShouldPersistTaps="handled">

        {/* Input */}
        <View style={styles.card}>
          <Text style={styles.cardLabel}>English  <Badge text="EN" color={COLORS.primary} /></Text>
          <TextInput
            style={styles.textInput}
            multiline
            numberOfLines={5}
            textAlignVertical="top"
            placeholder="Enter text to translate…"
            value={inputText}
            onChangeText={setInput}
          />
          <View style={styles.btnRow}>
            <TouchableOpacity style={styles.btnSecondary}
                              onPress={() => { setInput(''); setResult(null); }}>
              <Text style={styles.btnSecondaryText}>Clear</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.btnPrimary, loading && styles.btnDisabled]}
                              onPress={handleTranslate} disabled={loading}>
              <Text style={styles.btnPrimaryText}>
                {loading ? 'Translating…' : 'Translate ➜'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Spinner */}
        {loading && <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 16 }} />}

        {/* Result */}
        {result && (
          <View style={styles.card}>
            <Text style={styles.cardLabel}>
              Moroccan Arabic (Darija)  <Badge text="DA" color={COLORS.accent} />
            </Text>
            <Text style={styles.resultText}>{result.translatedText}</Text>
            <View style={styles.btnRow}>
              <TouchableOpacity style={styles.btnSecondary} onPress={handleCopy}>
                <Text style={styles.btnSecondaryText}>📋 Copy</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.btnSecondary} onPress={handleSpeak}>
                <Text style={styles.btnSecondaryText}>{speaking ? '⏹ Stop' : '🔊 Read Aloud'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// ─── Settings Screen ──────────────────────────────────────────────────────────
function SettingsScreen({ config, onSave, onBack }) {
  const [apiUrl,   setApiUrl]   = useState(config.apiUrl);
  const [username, setUsername] = useState(config.username);
  const [password, setPassword] = useState(config.password);

  return (
    <View style={styles.flex}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.primary} />
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack}>
          <Text style={styles.headerAction}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Settings</Text>
        <View style={{ width: 50 }} />
      </View>
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <View style={styles.card}>
          <SettingsField label="API URL"   value={apiUrl}   onChange={setApiUrl}   />
          <SettingsField label="Username" value={username} onChange={setUsername} />
          <SettingsField label="Password" value={password} onChange={setPassword} secureTextEntry />
          <TouchableOpacity style={[styles.btnPrimary, { marginTop: 16 }]}
                            onPress={() => onSave({ apiUrl, username, password })}>
            <Text style={styles.btnPrimaryText}>Save & Return</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

function SettingsField({ label, value, onChange, secureTextEntry = false }) {
  return (
    <View style={{ marginBottom: 14 }}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        style={styles.settingsInput}
        value={value}
        onChangeText={onChange}
        secureTextEntry={secureTextEntry}
        autoCapitalize="none"
      />
    </View>
  );
}

function Badge({ text, color }) {
  return (
    <Text style={[styles.badge, { color, backgroundColor: color + '1a' }]}>{text}</Text>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  flex:       { flex: 1, backgroundColor: COLORS.bg },
  container:  { flex: 1 },
  content:    { padding: 16, paddingBottom: 32, gap: 14 },

  header: {
    backgroundColor:  COLORS.primary,
    paddingTop:       Platform.OS === 'ios' ? 48 : 16,
    paddingBottom:    14,
    paddingHorizontal: 16,
    flexDirection:    'row',
    alignItems:       'center',
    justifyContent:   'space-between',
  },
  headerTitle:  { color: '#fff', fontSize: 18, fontWeight: '700' },
  headerAction: { color: '#fff', fontSize: 16 },

  card: {
    backgroundColor: COLORS.card,
    borderRadius:    10,
    padding:         14,
    borderWidth:     1,
    borderColor:     COLORS.border,
    elevation:       2,
    shadowColor:     '#000',
    shadowOpacity:   .08,
    shadowRadius:    4,
  },
  cardLabel: { fontWeight: '700', fontSize: 13, color: COLORS.muted, marginBottom: 8, flexDirection: 'row', alignItems: 'center' },

  textInput: {
    borderWidth:  1,
    borderColor:  COLORS.border,
    borderRadius: 6,
    padding:      10,
    fontSize:     15,
    minHeight:    110,
    color:        COLORS.text,
  },
  resultText: { fontSize: 16, lineHeight: 26, color: COLORS.text, marginBottom: 12 },

  btnRow:  { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 10 },

  btnPrimary:     { backgroundColor: COLORS.primary, paddingHorizontal: 18, paddingVertical: 10, borderRadius: 6 },
  btnPrimaryText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  btnDisabled:    { opacity: 0.6 },

  btnSecondary:     { backgroundColor: '#fff', paddingHorizontal: 14, paddingVertical: 9,
                      borderRadius: 6, borderWidth: 1, borderColor: COLORS.border },
  btnSecondaryText: { color: COLORS.primary, fontWeight: '600', fontSize: 14 },

  fieldLabel:    { fontSize: 13, fontWeight: '600', color: COLORS.muted, marginBottom: 4 },
  settingsInput: {
    borderWidth: 1, borderColor: COLORS.border, borderRadius: 6,
    padding: 10, fontSize: 14, color: COLORS.text,
  },

  badge: {
    fontSize: 11, fontWeight: '700', paddingHorizontal: 7, paddingVertical: 1,
    borderRadius: 10, overflow: 'hidden', marginLeft: 6,
  },
});
