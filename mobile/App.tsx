import { useState } from 'react';
import {
  FlatList,
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import ResourceCard from './src/components/ResourceCard';
import ResourceDetails from './src/components/ResourceDetails';
import { resources as initialResources } from './src/data/resources';
import config from './src/api-config.json';
import { loadCatalog } from './src/lib/api';
import type { Resource } from './src/types';

export default function App() {
  const [resources, setResources] = useState<Resource[]>(initialResources);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [hasLoaded, setHasLoaded] = useState(false);
  const [studentCode, setStudentCode] = useState('');
  const [showDiagnostics, setShowDiagnostics] = useState(false);
  const [favorites, setFavorites] = useState<Record<number, boolean>>({});
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [notes, setNotes] = useState<Record<number, string>>({});

  function toggleFavorite(id: number) {
    setFavorites(previous => ({ ...previous, [id]: !previous[id] }));
  }

  function saveNote(id: number, text: string) {
    setNotes(previous => ({ ...previous, [id]: text }));
  }

  async function refresh(url: string = config.success, timeoutMs = 8000) {
    setLoading(true);
    setError('');
    try {
      const next = await loadCatalog(url, studentCode, timeoutMs);
      setResources(next);
      setHasLoaded(true);
    } catch (cause) {
      const message =
        cause instanceof Error ? cause.message : 'Запит не вдався';
      const kept = hasLoaded
        ? 'Показано останні отримані дані'
        : 'Показано локальні запасні дані';
      setError(message + '. ' + kept + ' (' + resources.length + ').');
    } finally {
      setLoading(false);
    }
  }

  const selected = resources.find(resource => resource.id === selectedId);
  const term = query.trim().toLowerCase();
  const visible = resources.filter(resource =>
    resource.title.toLowerCase().includes(term)
  );
  const canRefresh = !loading && studentCode.trim() !== '';

  if (selectedId !== null) {
    if (!selected) {
      return (
        <SafeAreaProvider>
          <SafeAreaView style={styles.screen}>
            <Text style={styles.empty}>Ресурс не знайдено</Text>
            <Pressable
              onPress={() => setSelectedId(null)}
              style={styles.outlineButton}
              accessibilityRole="button"
            >
              <Text style={styles.outlineText}>До каталогу</Text>
            </Pressable>
          </SafeAreaView>
        </SafeAreaProvider>
      );
    }
    return (
      <SafeAreaProvider>
        <SafeAreaView style={styles.screen}>
          <ResourceDetails
            key={selected.id}
            resource={selected}
            savedNote={notes[selected.id] ?? ''}
            onSave={text => saveNote(selected.id, text)}
            onBack={() => setSelectedId(null)}
          />
        </SafeAreaView>
      </SafeAreaProvider>
    );
  }

  const header = (
    <View style={styles.headerBlock}>
      <View style={styles.header}>
        <Image
          source={require('./assets/resource.png')}
          style={styles.image}
          resizeMode="contain"
          accessibilityLabel="Навчальний ресурс"
        />
        <Text style={styles.heading}>Мій каталог навчання</Text>
      </View>

      <Text style={styles.label}>Індивідуальний код</Text>
      <TextInput
        value={studentCode}
        onChangeText={setStudentCode}
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
        accessibilityLabel="Індивідуальний код"
        style={styles.input}
      />
      {studentCode.trim() === '' && (
        <Text style={styles.hint}>
          Щоб оновити каталог, введіть індивідуальний код, який видав
          викладач.
        </Text>
      )}

      <View style={styles.buttonRow}>
        <Pressable
          onPress={() => refresh()}
          disabled={!canRefresh}
          style={[styles.button, !canRefresh && styles.disabled]}
          accessibilityRole="button"
        >
          <Text style={styles.buttonText}>Оновити каталог</Text>
        </Pressable>
        <Pressable
          onPress={() => setStudentCode('')}
          style={styles.outlineButton}
          accessibilityRole="button"
        >
          <Text style={styles.outlineText}>Вийти</Text>
        </Pressable>
      </View>

      <Text accessibilityLiveRegion="polite" style={styles.status}>
        {loading
          ? 'Завантаження…'
          : hasLoaded
          ? 'Дані з сервера: ' + resources.length + ' записів'
          : 'Дані: локальні запасні (ще не оновлено з сервера)'}
      </Text>
      {error !== '' && <Text style={styles.error}>{error}</Text>}

      <Pressable
        onPress={() => setShowDiagnostics(previous => !previous)}
        style={styles.outlineButton}
        accessibilityRole="button"
      >
        <Text style={styles.outlineText}>
          {showDiagnostics ? 'Сховати діагностику' : 'Показати діагностику'}
        </Text>
      </Pressable>
      {showDiagnostics && (
        <View style={styles.diagnostics}>
          <Pressable
            onPress={() => refresh(config.success)}
            disabled={!canRefresh}
            style={[styles.outlineButton, !canRefresh && styles.disabled]}
            accessibilityRole="button"
          >
            <Text style={styles.outlineText}>/success</Text>
          </Pressable>
          <Pressable
            onPress={() => refresh(config.empty)}
            disabled={!canRefresh}
            style={[styles.outlineButton, !canRefresh && styles.disabled]}
            accessibilityRole="button"
          >
            <Text style={styles.outlineText}>/empty</Text>
          </Pressable>
          <Pressable
            onPress={() => refresh(config.invalid)}
            disabled={!canRefresh}
            style={[styles.outlineButton, !canRefresh && styles.disabled]}
            accessibilityRole="button"
          >
            <Text style={styles.outlineText}>/invalid</Text>
          </Pressable>
          <Pressable
            onPress={() => refresh(config.error)}
            disabled={!canRefresh}
            style={[styles.outlineButton, !canRefresh && styles.disabled]}
            accessibilityRole="button"
          >
            <Text style={styles.outlineText}>/error</Text>
          </Pressable>
          <Pressable
            onPress={() => refresh(config.slow, 500)}
            disabled={!canRefresh}
            style={[styles.outlineButton, !canRefresh && styles.disabled]}
            accessibilityRole="button"
          >
            <Text style={styles.outlineText}>/slow (500 мс)</Text>
          </Pressable>
        </View>
      )}

      <Text style={styles.label}>Пошук за назвою</Text>
      <TextInput
        value={query}
        onChangeText={setQuery}
        accessibilityLabel="Пошук за назвою"
        style={styles.input}
      />
      <View style={styles.infoRow}>
        <Text style={styles.count}>Знайдено: {visible.length}</Text>
        <Pressable
          onPress={() => setQuery('')}
          style={styles.outlineButton}
          accessibilityRole="button"
        >
          <Text style={styles.outlineText}>Очистити пошук</Text>
        </Pressable>
      </View>
    </View>
  );

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.screen}>
        <FlatList
          data={visible}
          extraData={{ favorites, notes }}
          keyExtractor={item => String(item.id)}
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={header}
          renderItem={({ item }) => (
            <ResourceCard
              resource={item}
              isFavorite={Boolean(favorites[item.id])}
              onToggle={() => toggleFavorite(item.id)}
              onOpen={() => setSelectedId(item.id)}
            />
          )}
          ListEmptyComponent={
            <Text style={styles.empty}>
              {resources.length === 0
                ? 'Сервер повернув порожній каталог.'
                : 'За цим запитом нічого не знайдено. Змініть запит або натисніть «Очистити пошук».'}
            </Text>
          }
          contentContainerStyle={styles.list}
        />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, padding: 20, backgroundColor: '#EEF2FF' },
  headerBlock: { marginBottom: 12 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  image: { width: 48, height: 48 },
  heading: { flex: 1, fontSize: 26, fontWeight: '700' },
  label: { fontSize: 16, marginBottom: 6, marginTop: 8, color: '#1F2937' },
  input: {
    borderWidth: 1,
    borderColor: '#6B7280',
    borderRadius: 8,
    padding: 10,
    fontSize: 16,
    backgroundColor: '#FFFFFF',
    color: '#111827',
  },
  hint: { fontSize: 14, color: '#4B5563', marginTop: 6 },
  buttonRow: { flexDirection: 'row', gap: 12, marginTop: 12 },
  button: {
    flex: 1,
    minHeight: 48,
    justifyContent: 'center',
    borderRadius: 8,
    backgroundColor: '#4F46E5',
  },
  buttonText: { fontSize: 16, color: '#FFFFFF', textAlign: 'center' },
  disabled: { opacity: 0.4 },
  outlineButton: {
    minHeight: 48,
    paddingHorizontal: 12,
    justifyContent: 'center',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#4F46E5',
    marginTop: 8,
  },
  outlineText: { fontSize: 16, color: '#4F46E5', textAlign: 'center' },
  status: { fontSize: 16, color: '#1F2937', marginTop: 12 },
  error: { fontSize: 16, color: '#B91C1C', marginTop: 6 },
  diagnostics: { gap: 4 },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginVertical: 8,
  },
  count: { fontSize: 16, color: '#1F2937' },
  list: { gap: 12, paddingBottom: 20 },
  empty: { fontSize: 16, color: '#4B5563' },
});