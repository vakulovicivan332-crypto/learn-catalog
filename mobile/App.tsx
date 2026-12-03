import { useCallback, useEffect, useRef, useState } from 'react';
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
import {
  emptySaved,
  readSaved,
  resetSaved,
  withFavorite,
  withNote,
  writeSaved,
} from './src/lib/saved';
import type { SavedData } from './src/lib/saved';
import type { Resource } from './src/types';

type LoadStatus = 'loading' | 'ready' | 'error';
type Screen = 'catalog' | 'favorites';

export default function App() {
  const [resources, setResources] = useState<Resource[]>(initialResources);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [hasLoaded, setHasLoaded] = useState(false);
  const [studentCode, setStudentCode] = useState('');
  const [showDiagnostics, setShowDiagnostics] = useState(false);
  const [saved, setSaved] = useState<SavedData>(emptySaved);
  const [loadStatus, setLoadStatus] = useState<LoadStatus>('loading');
  const [loadError, setLoadError] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const [screen, setScreen] = useState<Screen>('catalog');
  const busy = useRef(false);
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const favorites = saved.favorites;
  const notes = saved.notes;
  const editable = loadStatus === 'ready' && !saving;

  // 1. READ: при старті читаємо сховище. Порожній стан не записуємо
  //    до завершення читання, щоб не затерти збережене.
  const loadSaved = useCallback(async () => {
    setLoadStatus('loading');
    setLoadError('');
    try {
      const data = await readSaved();
      setSaved(data);
      setLoadStatus('ready');
    } catch (cause) {
      setLoadError(
        cause instanceof Error ? cause.message : 'Не вдалося прочитати дані'
      );
      setLoadStatus('error');
    }
  }, []);

  useEffect(() => {
    loadSaved();
  }, [loadSaved]);

  // 3. WRITE: спочатку запис на пристрій, і лише після успіху — спільний стан.
  async function persist(next: SavedData): Promise<boolean> {
    if (loadStatus !== 'ready' || busy.current) {
      return false;
    }
    busy.current = true;
    setSaving(true);
    setSaveError('');
    try {
      await writeSaved(next);
      setSaved(next);
      return true;
    } catch (cause) {
      setSaveError(
        'Не вдалося записати на пристрій' +
          (cause instanceof Error ? ': ' + cause.message : '') +
          '. Спробуйте ще раз.'
      );
      return false;
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }

  function toggleFavorite(id: number) {
    persist(withFavorite(saved, id, !saved.favorites[id]));
  }

  function saveNote(id: number, text: string) {
    return persist(withNote(saved, id, text));
  }

  function deleteNote(id: number) {
    return persist(withNote(saved, id, ''));
  }

  async function doReset() {
    try {
      await resetSaved();
      setConfirmReset(false);
      await loadSaved();
    } catch (cause) {
      setLoadError(
        cause instanceof Error ? cause.message : 'Не вдалося скинути дані'
      );
    }
  }

  const missingFavoriteIds = Object.keys(favorites)
    .map(Number)
    .filter(id => !resources.some(resource => resource.id === id));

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
  const visible = resources.filter(
    resource =>
      resource.title.toLowerCase().includes(term) &&
      (screen === 'catalog' || Boolean(favorites[resource.id]))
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
            disabled={!editable}
            onSave={text => saveNote(selected.id, text)}
            onDelete={() => deleteNote(selected.id)}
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

      {loadStatus === 'loading' && (
        <Text accessibilityLiveRegion="polite" style={styles.status}>
          Відновлюємо дані…
        </Text>
      )}
      {loadStatus === 'error' && (
        <View>
          <Text style={styles.error}>
            Не вдалося прочитати збережені дані: {loadError} Запис не змінено.
          </Text>
          <Pressable
            onPress={loadSaved}
            style={styles.button}
            accessibilityRole="button"
          >
            <Text style={styles.buttonText}>Повторити читання</Text>
          </Pressable>
          {!confirmReset ? (
            <Pressable
              onPress={() => setConfirmReset(true)}
              style={styles.outlineButton}
              accessibilityRole="button"
            >
              <Text style={styles.outlineText}>Скинути збережені дані…</Text>
            </Pressable>
          ) : (
            <View>
              <Text style={styles.error}>
                Буде видалено всі ваші обране та примітки. Продовжити?
              </Text>
              <Pressable
                onPress={doReset}
                style={styles.outlineButton}
                accessibilityRole="button"
              >
                <Text style={styles.outlineText}>Так, скинути</Text>
              </Pressable>
              <Pressable
                onPress={() => setConfirmReset(false)}
                style={styles.outlineButton}
                accessibilityRole="button"
              >
                <Text style={styles.outlineText}>Скасувати</Text>
              </Pressable>
            </View>
          )}
        </View>
      )}
      {saveError !== '' && <Text style={styles.error}>{saveError}</Text>}

      <View style={styles.buttonRow}>
        <Pressable
          onPress={() => setScreen('catalog')}
          style={[styles.tab, screen === 'catalog' && styles.tabActive]}
          accessibilityRole="button"
        >
          <Text
            style={screen === 'catalog' ? styles.buttonText : styles.outlineText}
          >
            Каталог
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setScreen('favorites')}
          style={[styles.tab, screen === 'favorites' && styles.tabActive]}
          accessibilityRole="button"
        >
          <Text
            style={
              screen === 'favorites' ? styles.buttonText : styles.outlineText
            }
          >
            Обране ({Object.keys(favorites).length})
          </Text>
        </Pressable>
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
          extraData={{ saved, screen, editable, resources }}
          keyExtractor={item => String(item.id)}
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={header}
          renderItem={({ item }) => (
            <ResourceCard
              resource={item}
              isFavorite={Boolean(favorites[item.id])}
              disabled={!editable}
              onToggle={() => toggleFavorite(item.id)}
              onOpen={() => setSelectedId(item.id)}
            />
          )}
          ListFooterComponent={
            screen === 'favorites' && missingFavoriteIds.length > 0 ? (
              <View style={styles.missingBlock}>
                {missingFavoriteIds.map(id => (
                  <View key={id} style={styles.missingCard}>
                    <Text style={styles.missingTitle}>
                      Ресурс {id}: Ресурс зараз недоступний
                    </Text>
                    <Text style={styles.empty}>
                      Запис збережено на пристрої; він з’явиться знову, коли
                      ресурс повернеться в каталог.
                    </Text>
                    <Pressable
                      onPress={() => persist(withFavorite(saved, id, false))}
                      disabled={!editable}
                      style={[styles.outlineButton, !editable && styles.disabled]}
                      accessibilityRole="button"
                    >
                      <Text style={styles.outlineText}>Прибрати з обраного</Text>
                    </Pressable>
                  </View>
                ))}
              </View>
            ) : null
          }
          ListEmptyComponent={
            <Text style={styles.empty}>
              {screen === 'favorites' && missingFavoriteIds.length === 0
                ? 'В обраному поки порожньо. Відкрийте «Каталог» і натисніть «Додати в обране» на потрібному ресурсі.'
                : screen === 'favorites'
                ? ''
                : resources.length === 0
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
  tab: {
    flex: 1,
    minHeight: 48,
    justifyContent: 'center',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#4F46E5',
  },
  tabActive: { backgroundColor: '#4F46E5' },
  missingBlock: { marginTop: 12, gap: 12 },
  missingCard: {
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#B91C1C',
  },
  missingTitle: { fontSize: 18, fontWeight: '700', color: '#B91C1C' },
});