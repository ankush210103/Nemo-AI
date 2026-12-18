import { Ionicons } from '@expo/vector-icons';
import { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeInRight, LinearTransition } from 'react-native-reanimated';
import { Nemo } from '@/components/nemo/Nemo';
import { NemoSays } from '@/components/nemo/SpeechBubble';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { MoneyInput, Input } from '@/components/ui/Input';
import { ProgressBar } from '@/components/ui/Progress';
import { Tappable } from '@/components/ui/Pressable';
import { Segmented } from '@/components/ui/Segmented';
import { Sheet } from '@/components/ui/Sheet';
import { Text } from '@/components/ui/Text';
import { api } from '@/lib/api';
import { EXPENSE_CATEGORIES, EXPENSE_META, INCOME_META, INCOME_SOURCES, categoryMeta } from '@/lib/categories';
import { formatBytes, pickPdf, readBase64, type PickedPdf } from '@/lib/files';
import { longDate, money, shortDate } from '@/lib/format';
import { haptic } from '@/lib/haptics';
import type { ExtractedTransaction, Statement } from '@/lib/types';
import { colors, radius } from '@/theme/tokens';

type Stage = 'pick' | 'preview' | 'processing' | 'failed' | 'review' | 'importing';

const STEPS = ['Uploading securely', 'Reading your statement', 'Finding income & spending', 'Sorting into categories'];

interface Props {
  /** Called after the reviewed transactions are imported. */
  onDone: (result: { imported: number }) => void;
  /** Fill planned income/expenses from the statement (used in onboarding). */
  applyToProfile?: boolean;
}

export function StatementFlow({ onDone, applyToProfile = true }: Props) {
  const [stage, setStage] = useState<Stage>('pick');
  const [file, setFile] = useState<PickedPdf | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [statement, setStatement] = useState<Statement | null>(null);
  const [rows, setRows] = useState<ExtractedTransaction[]>([]);
  const [stepIndex, setStepIndex] = useState(0);
  const [editing, setEditing] = useState<number | null>(null);
  const poll = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => () => void (poll.current && clearInterval(poll.current)), []);

  // Fake-but-honest progress: advance the visible steps while the server works.
  useEffect(() => {
    if (stage !== 'processing') return;
    const t = setInterval(() => setStepIndex((i) => Math.min(STEPS.length - 1, i + 1)), 2200);
    return () => clearInterval(t);
  }, [stage]);

  const choose = async () => {
    setError(null);
    try {
      const picked = await pickPdf();
      if (picked) {
        haptic.select();
        setFile(picked);
        setStage('preview');
      }
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const upload = async () => {
    if (!file) return;
    setStage('processing');
    setStepIndex(0);
    try {
      const data = await readBase64(file.uri);
      const { statement: created } = await api.uploadStatement({ fileName: file.name, data });
      setStepIndex(1);
      poll.current = setInterval(async () => {
        try {
          const { statement: s } = await api.statement(created.id);
          if (s.status === 'processing') return;
          if (poll.current) clearInterval(poll.current);
          if (s.status === 'failed') {
            haptic.error();
            setError(s.error ?? 'I couldn’t read this statement.');
            setStage('failed');
          } else {
            haptic.success();
            setStatement(s);
            setRows(s.transactions);
            setStage('review');
          }
        } catch {
          /* keep polling through brief network hiccups */
        }
      }, 1500);
    } catch (e) {
      setError((e as Error).message);
      setStage('failed');
    }
  };

  const importNow = async () => {
    if (!statement) return;
    setStage('importing');
    try {
      const res = await api.importStatement(statement.id, { transactions: rows, applyToProfile });
      haptic.success();
      onDone(res);
    } catch (e) {
      setError((e as Error).message);
      setStage('review');
    }
  };

  const summary = useMemo(() => {
    const income = rows.filter((r) => r.type === 'income').reduce((a, r) => a + r.amount, 0);
    const spend = rows.filter((r) => r.type === 'expense').reduce((a, r) => a + r.amount, 0);
    const byCat: Record<string, number> = {};
    rows.filter((r) => r.type === 'expense').forEach((r) => (byCat[r.category] = (byCat[r.category] ?? 0) + r.amount));
    const cats = Object.entries(byCat).sort((a, b) => b[1] - a[1]);
    return { income, spend, cats };
  }, [rows]);

  // --- render -------------------------------------------------------------------------
  if (stage === 'pick' || stage === 'preview') {
    return (
      <View>
        <NemoSays mood="curious" size={72}>
          <Text variant="small">
            Share your latest bank statement (PDF) and I’ll pull out your transactions, spot your income and sort your spending.
          </Text>
        </NemoSays>

        {stage === 'preview' && file ? (
          <Animated.View entering={FadeInDown.springify()}>
            <Card style={styles.fileCard}>
              <View style={styles.pdfThumb}>
                <View style={styles.pdfFold} />
                <Text variant="caption" color={colors.coral}>
                  PDF
                </Text>
                {[0, 1, 2, 3].map((l) => (
                  <View key={l} style={[styles.pdfLine, { width: 30 - l * 4 }]} />
                ))}
              </View>
              <View style={{ flex: 1 }}>
                <Text variant="title" numberOfLines={2}>
                  {file.name}
                </Text>
                <Text variant="small" color={colors.muted}>
                  {formatBytes(file.size)} · ready to read
                </Text>
                <Tappable onPress={choose} style={{ marginTop: 6 }}>
                  <Text variant="caption" color={colors.primaryDeep}>
                    CHOOSE A DIFFERENT FILE
                  </Text>
                </Tappable>
              </View>
            </Card>
            <Button title="Read my statement" icon="sparkles" onPress={upload} style={{ marginTop: 16 }} />
          </Animated.View>
        ) : (
          <Tappable onPress={choose} style={styles.dropZone}>
            <View style={styles.dropIcon}>
              <Ionicons name="cloud-upload" size={30} color={colors.primaryDeep} />
            </View>
            <Text variant="h3" style={{ marginTop: 12 }}>
              Choose a PDF statement
            </Text>
            <Text variant="small" color={colors.muted} align="center" style={{ marginTop: 4 }}>
              Up to 10 MB · unlocked PDFs only
            </Text>
          </Tappable>
        )}

        {error ? (
          <Animated.View entering={FadeIn} style={styles.errorBox}>
            <Ionicons name="alert-circle" size={18} color={colors.coral} />
            <Text variant="small" color={colors.coral} style={{ flex: 1 }}>
              {error}
            </Text>
          </Animated.View>
        ) : null}

        <View style={styles.privacy}>
          <Ionicons name="shield-checkmark" size={16} color={colors.primaryDeep} />
          <Text variant="caption" color={colors.inkSoft} style={{ flex: 1 }}>
            The file is read once to extract transactions and isn’t stored. You review everything before it’s saved.
          </Text>
        </View>
      </View>
    );
  }

  if (stage === 'processing') {
    return (
      <View style={{ alignItems: 'center', paddingTop: 20 }}>
        <Nemo size={150} mood="thinking" />
        <Text variant="h2" align="center" style={{ marginTop: 16 }}>
          Reading your statement…
        </Text>
        <Text variant="small" color={colors.muted} align="center" style={{ marginTop: 4 }}>
          Usually takes 10–20 seconds
        </Text>
        <Card style={{ alignSelf: 'stretch', marginTop: 24, gap: 14 }}>
          {STEPS.map((s, i) => (
            <View key={s} style={styles.stepRow}>
              {i < stepIndex ? (
                <Ionicons name="checkmark-circle" size={22} color={colors.primary} />
              ) : i === stepIndex ? (
                <Animated.View entering={FadeIn}>
                  <Ionicons name="ellipse" size={22} color={colors.sun} />
                </Animated.View>
              ) : (
                <Ionicons name="ellipse-outline" size={22} color={colors.line} />
              )}
              <Text variant="title" color={i <= stepIndex ? colors.ink : colors.muted}>
                {s}
              </Text>
            </View>
          ))}
          <ProgressBar value={(stepIndex + 1) / (STEPS.length + 1)} height={6} />
        </Card>
      </View>
    );
  }

  if (stage === 'failed') {
    return (
      <View style={{ alignItems: 'center', paddingTop: 20 }}>
        <Nemo size={140} mood="worried" />
        <Text variant="h2" align="center" style={{ marginTop: 16 }}>
          I couldn’t read that one
        </Text>
        <Text variant="body" color={colors.inkSoft} align="center" style={{ marginTop: 8, maxWidth: 320 }}>
          {error}
        </Text>
        <Button title="Try another file" icon="document" onPress={() => setStage('pick')} style={{ marginTop: 24, alignSelf: 'stretch' }} />
        {file ? <Button title="Retry this file" variant="ghost" onPress={upload} style={{ marginTop: 6 }} /> : null}
      </View>
    );
  }

  // review / importing
  const editingRow = editing != null ? rows[editing] : null;
  const setRow = (patch: Partial<ExtractedTransaction>) =>
    setRows((list) => list.map((r, i) => (i === editing ? { ...r, ...patch } : r)));

  return (
    <View>
      <NemoSays mood="proud" size={70}>
        <Text variant="small">
          Found <Text variant="small" style={{ fontFamily: 'Nunito_900Black' }}>{rows.length} transactions</Text>
          {statement?.bankName ? ` from ${statement.bankName}` : ''}. Tap any row to fix it before I save.
        </Text>
      </NemoSays>

      <Card style={{ marginTop: 16 }}>
        <View style={styles.rowBetween}>
          <Text variant="label" color={colors.primaryDeep}>
            Statement summary
          </Text>
          <Badge kind="actual" label="From statement" />
        </View>
        {statement?.periodStart ? (
          <Text variant="caption" color={colors.muted} style={{ marginTop: 4 }}>
            {longDate(statement.periodStart)} – {longDate(statement.periodEnd!)}
          </Text>
        ) : null}
        <View style={styles.summaryRow}>
          <Stat label="Money in" value={money(summary.income)} color={colors.primaryDeep} />
          <Stat label="Money out" value={money(summary.spend)} color={colors.coral} />
          <Stat label="Net" value={money(summary.income - summary.spend, { sign: true })} color={colors.ink} />
        </View>
        <View style={{ gap: 8, marginTop: 6 }}>
          {summary.cats.slice(0, 5).map(([cat, total]) => {
            const meta = categoryMeta('expense', cat);
            return (
              <View key={cat}>
                <View style={styles.rowBetween}>
                  <Text variant="small">{meta.label}</Text>
                  <Text variant="small" style={{ fontFamily: 'Nunito_800ExtraBold' }}>
                    {money(total)}
                  </Text>
                </View>
                <ProgressBar value={total / (summary.cats[0]?.[1] || 1)} color={meta.color} height={6} style={{ marginTop: 4 }} />
              </View>
            );
          })}
        </View>
      </Card>

      <Text variant="label" color={colors.muted} style={{ marginTop: 22, marginBottom: 8 }}>
        Transactions
      </Text>
      {rows.map((r, i) => {
        const meta = categoryMeta(r.type, r.category);
        return (
          <Animated.View key={`${r.date}-${i}`} entering={FadeInRight.delay(Math.min(i, 12) * 25)} layout={LinearTransition}>
            <Tappable onPress={() => setEditing(i)} style={styles.txRow}>
              <View style={[styles.txIcon, { backgroundColor: meta.tint }]}>
                <Ionicons name={meta.icon} size={18} color={meta.color} />
              </View>
              <View style={{ flex: 1 }}>
                <Text variant="title" numberOfLines={1}>
                  {r.description || meta.label}
                </Text>
                <Text variant="caption" color={colors.muted}>
                  {shortDate(r.date)} · {meta.label}
                </Text>
              </View>
              <Text variant="title" color={r.type === 'income' ? colors.primaryDeep : colors.ink}>
                {r.type === 'income' ? '+' : '−'}
                {money(r.amount).replace('−', '')}
              </Text>
            </Tappable>
          </Animated.View>
        );
      })}

      {error ? (
        <Text variant="small" color={colors.coral} style={{ marginTop: 12 }}>
          {error}
        </Text>
      ) : null}

      <Button
        title={`Looks right — import ${rows.length}`}
        icon="checkmark-done"
        loading={stage === 'importing'}
        disabled={!rows.length}
        onPress={importNow}
        style={{ marginTop: 20 }}
      />

      <Sheet visible={!!editingRow} onClose={() => setEditing(null)} title="Edit transaction">
        {editingRow ? (
          <View style={{ gap: 14 }}>
            <Segmented
              options={[
                { value: 'expense', label: 'Expense' },
                { value: 'income', label: 'Income' },
              ]}
              value={editingRow.type}
              onChange={(type) => setRow({ type, category: type === 'income' ? 'salary' : 'other' })}
            />
            <Input label="Description" value={editingRow.description} onChangeText={(description) => setRow({ description })} />
            <MoneyInput label="Amount" value={editingRow.amount} onChangeValue={(amount) => setRow({ amount })} />
            <View style={styles.chips}>
              {(editingRow.type === 'income' ? INCOME_SOURCES : EXPENSE_CATEGORIES).map((c) => {
                const meta = editingRow.type === 'income' ? INCOME_META[c as keyof typeof INCOME_META] : EXPENSE_META[c as keyof typeof EXPENSE_META];
                return (
                  <Chip key={c} size="sm" icon={meta.icon} label={meta.label} color={meta.color} selected={editingRow.category === c} onPress={() => setRow({ category: c })} />
                );
              })}
            </View>
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 6 }}>
              <Button
                style={{ flex: 1 }}
                variant="danger"
                icon="trash"
                title="Remove"
                onPress={() => {
                  setRows((list) => list.filter((_, i) => i !== editing));
                  setEditing(null);
                }}
              />
              <Button style={{ flex: 1 }} title="Done" onPress={() => setEditing(null)} />
            </View>
          </View>
        ) : null}
      </Sheet>
    </View>
  );
}

function Stat({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <View style={{ flex: 1 }}>
      <Text variant="caption" color={colors.muted}>
        {label}
      </Text>
      <Text variant="title" color={color} style={{ fontFamily: 'Nunito_900Black' }}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  dropZone: {
    marginTop: 20,
    alignItems: 'center',
    paddingVertical: 34,
    borderRadius: radius.xl,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.mintLine,
    backgroundColor: '#F2FAFE',
  },
  dropIcon: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primarySoft },
  fileCard: { flexDirection: 'row', gap: 14, alignItems: 'center', marginTop: 20 },
  pdfThumb: {
    width: 62,
    height: 78,
    borderRadius: 10,
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.line,
    alignItems: 'center',
    paddingTop: 10,
    gap: 5,
  },
  pdfFold: { position: 'absolute', top: 0, right: 0, width: 14, height: 14, backgroundColor: colors.bgDeep, borderBottomLeftRadius: 6 },
  pdfLine: { height: 3, borderRadius: 2, backgroundColor: colors.bgDeep },
  errorBox: { flexDirection: 'row', gap: 8, alignItems: 'center', marginTop: 14, padding: 14, borderRadius: radius.md, backgroundColor: colors.coralSoft },
  privacy: { flexDirection: 'row', gap: 8, alignItems: 'flex-start', marginTop: 20, paddingHorizontal: 4 },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  summaryRow: { flexDirection: 'row', marginVertical: 14 },
  txRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  txIcon: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
