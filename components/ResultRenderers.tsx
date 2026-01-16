import { formatDuration } from '@/lib/notifications';
import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

// NOTE STYLE: Minimalist, typography-driven, no cards/shadows.

// Personal Plan Renderer
export function PersonalPlanRenderer({ result, onCopy }: { result: any; onCopy: (text: string) => void }) {
  return (
    <View style={styles.noteContainer}>
      {/* Header / Meta */}
      <View style={styles.noteHeader}>
        <Text style={styles.noteTitle}>{result.taskName || 'Personal Plan'}</Text>
        <TouchableOpacity onPress={() => onCopy('Copied plan')} style={styles.copyBtn}>
          <Ionicons name="copy-outline" size={16} color="#6b7280" />
        </TouchableOpacity>
      </View>

      {/* Draft Badge */}
      <View style={styles.draftBadge}>
        <Text style={styles.draftBadgeText}>STRATEGIC DRAFT</Text>
      </View>

      {/* Summary */}
      {result.summary && <Text style={styles.noteSummary}>{result.summary}</Text>}

      {/* Budget */}
      {result.budget && (
        <View style={styles.noteSection}>
          <Text style={styles.h2}>Budget</Text>
          <View style={styles.bulletList}>
            <Text style={styles.bulletItem}>
              <Text style={styles.bold}>Total:</Text> {result.budget.currency} {result.budget.total?.toLocaleString()}
            </Text>
            {result.budget.remaining !== undefined && (
              <Text style={styles.bulletItem}>
                <Text style={styles.bold}>Remaining:</Text> {result.budget.currency} {result.budget.remaining?.toLocaleString()}
              </Text>
            )}
            {result.budget.categories?.map((cat: any, idx: number) => (
              <Text key={idx} style={styles.bulletItem}>
                • {cat.name}: {result.budget.currency} {cat.allocated?.toLocaleString()}
              </Text>
            ))}
          </View>
        </View>
      )}

      {/* Execution Steps */}
      {result.executionSteps?.length > 0 && (
        <View style={styles.noteSection}>
          <Text style={styles.h2}>Execution Steps</Text>
          {result.executionSteps.map((step: any, i: number) => (
            <View key={step.id || i} style={styles.numberedItem}>
              <Text style={styles.number}>{i + 1}.</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.itemTitle}>{step.action}</Text>
                <Text style={styles.itemDesc}>{step.details}</Text>
                {step.tips?.map((tip: string, k: number) => (
                  <Text key={k} style={styles.tipText}>💡 {tip}</Text>
                ))}
              </View>
            </View>
          ))}
        </View>
      )}

      {/* Constraints & Risks (Grouped) */}
      {(result.constraints?.length > 0 || result.risks?.length > 0) && (
        <View style={styles.noteSection}>
          <Text style={styles.h2}>Critical Factors</Text>
          {result.constraints?.map((c: string, i: number) => (
            <Text key={`c-${i}`} style={styles.bulletItem}>⚠️ {c}</Text>
          ))}
          {result.risks?.map((r: any, i: number) => (
            <Text key={`r-${i}`} style={styles.bulletItem}>🚨 {r.risk} (Mitigation: {r.mitigation})</Text>
          ))}
        </View>
      )}

      {/* Timeline */}
      {result.timeline && (
        <View style={styles.noteSection}>
          <Text style={styles.h2}>Timeline</Text>
          <Text style={styles.bodyText}>{result.timeline}</Text>
        </View>
      )}
    </View>
  );
}

// Software/Business Renderer
export function SoftwareRequirementRenderer({ result, onCopy }: { result: any; onCopy: (text: string) => void }) {
  return (
    <View style={styles.noteContainer}>
      <View style={styles.noteHeader}>
        <Text style={styles.noteTitle}>{result.taskName || 'Project Plan'}</Text>
        <TouchableOpacity onPress={() => onCopy('Copied project plan')} style={styles.copyBtn}>
          <Ionicons name="copy-outline" size={16} color="#6b7280" />
        </TouchableOpacity>
      </View>

      {/* Executive Summary */}
      {result.executiveSummary && (
        <View style={styles.noteSection}>
          <Text style={styles.h2}>Executive Summary</Text>
          {result.executiveSummary.problemStatement && (
            <Text style={styles.bodyText}>{result.executiveSummary.problemStatement}</Text>
          )}
          {result.executiveSummary.immediateActions?.length > 0 && (
            <View style={styles.bulletList}>
              <Text style={styles.h3}>Immediate Actions</Text>
              {result.executiveSummary.immediateActions.map((action: string, i: number) => (
                <Text key={i} style={styles.bulletItem}>• {action}</Text>
              ))}
            </View>
          )}
        </View>
      )}

      {/* Time-Phased Plan */}
      {result.timePhasedPlan && (
        <View style={styles.noteSection}>
          <Text style={styles.h2}>Time-Phased Plan</Text>
          {[result.timePhasedPlan.phase1, result.timePhasedPlan.phase2, result.timePhasedPlan.phase3].map((phase: any, i: number) => {
            if (!phase) return null;
            return (
              <View key={i} style={styles.subSection}>
                <Text style={styles.h3}>Phase {i + 1}: {phase.name || 'Untitled'}</Text>
                <Text style={styles.bodyText}>{phase.description}</Text>
                {phase.timeline && <Text style={styles.metaText}>📅 {phase.timeline}</Text>}
              </View>
            );
          })}
        </View>
      )}

      {/* Functional Requirements */}
      {result.functionalRequirements?.length > 0 && (
        <View style={styles.noteSection}>
          <Text style={styles.h2}>Requirements</Text>
          {result.functionalRequirements.map((req: any, i: number) => (
            <View key={i} style={styles.subSection}>
              <Text style={styles.h3}>{req.id}: {req.title}</Text>
              <Text style={styles.bodyText}>{req.description}</Text>
              {req.acceptanceCriteria?.map((ac: string, k: number) => (
                <Text key={k} style={styles.bulletItem}>✓ {ac}</Text>
              ))}
            </View>
          ))}
        </View>
      )}

      {/* User Stories */}
      {result.userStories?.length > 0 && (
        <View style={styles.noteSection}>
          <Text style={styles.h2}>User Stories</Text>
          {result.userStories.map((story: any, i: number) => (
            <Text key={i} style={styles.bulletItem}>
              • As a <Text style={styles.bold}>{story.persona}</Text>, I want to {story.action} so that {story.benefit}
            </Text>
          ))}
        </View>
      )}

      {/* Unclear Points */}
      {result.unclearPoints?.length > 0 && (
        <View style={styles.noteSection}>
          <Text style={styles.h2}>❓ Unclear Points</Text>
          {result.unclearPoints.map((point: any, i: number) => (
            <View key={i} style={styles.subSection}>
              <Text style={styles.h3}>{point.issue}</Text>
              <Text style={styles.bodyText}>Impact: {point.impact}</Text>
              <Text style={styles.tipText}>Suggestion: {point.suggestedResolution}</Text>
            </View>
          ))}
        </View>
      )}

      {/* Questions for Stakeholder */}
      {result.questionsForStakeholder?.length > 0 && (
        <View style={styles.noteSection}>
          <Text style={styles.h2}>Questions for Stakeholders</Text>
          {result.questionsForStakeholder.map((q: any, i: number) => (
            <View key={i} style={styles.bulletList}>
              <Text style={styles.h3}>Q: {q.question}</Text>
              <Text style={styles.bodyText}>Context: {q.context}</Text>
              {q.options?.length > 0 && (
                <Text style={styles.metaText}>Options: {q.options.join(', ')}</Text>
              )}
            </View>
          ))}
        </View>
      )}

      {/* Risks */}
      {result.risks?.length > 0 && (
        <View style={styles.noteSection}>
          <Text style={styles.h2}>⚠️ Risks</Text>
          {result.risks.map((risk: any, i: number) => (
            <View key={i} style={styles.bulletList}>
              <Text style={styles.bulletItem}>🚨 {risk.risk}</Text>
              <Text style={styles.metaText}>Mitigation: {risk.mitigation}</Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

// Blame-Proof Renderer
export function BlameProofRenderer({ result, onCopy }: { result: any; onCopy: (text: string) => void }) {
  return (
    <View style={styles.noteContainer}>
      <View style={styles.noteHeader}>
        <Text style={styles.noteTitle}>Blame-Proof Documentation</Text>
        <TouchableOpacity onPress={() => onCopy(result.paperTrailEmail)} style={styles.copyBtn}>
          <Ionicons name="copy-outline" size={16} color="#6b7280" />
        </TouchableOpacity>
      </View>

      {/* Paper Trail Email */}
      <View style={styles.noteSection}>
        <Text style={styles.h2}>Paper Trail Email</Text>
        <View style={styles.quoteBlock}>
          <Text style={styles.quoteText}>{result.paperTrailEmail}</Text>
        </View>
      </View>

      {/* Action Plan */}
      {result.actionPlan && (
        <View style={styles.noteSection}>
          <Text style={styles.h2}>Action Plan</Text>
          {result.actionPlan.immediateActions?.length > 0 && (
            <View style={styles.bulletList}>
              <Text style={styles.h3}>Immediate</Text>
              {result.actionPlan.immediateActions.map((a: string, i: number) => (
                <Text key={i} style={styles.bulletItem}>• {a}</Text>
              ))}
            </View>
          )}
          {result.actionPlan.blockers?.length > 0 && (
            <View style={styles.bulletList}>
              <Text style={styles.h3}>Blockers</Text>
              {result.actionPlan.blockers.map((b: any, i: number) => (
                <Text key={i} style={[styles.bulletItem, { color: '#b91c1c' }]}>• {b.blocker}</Text>
              ))}
            </View>
          )}
        </View>
      )}
    </View>
  );
}

// SOP Renderer
export function SOPRenderer({ result, onCopy }: { result: any; onCopy: (text: string) => void }) {
  return (
    <View style={styles.noteContainer}>
      <View style={{ marginBottom: 8 }}>
        <Text style={styles.noteTitle}>{result.name || 'SOP'}</Text>
        <Text style={styles.metaText}>{result.steps?.length || 0} steps • {formatDuration(result.totalDuration || 0)}</Text>
      </View>

      <Text style={styles.noteSummary}>{result.summary}</Text>

      <View style={styles.noteSection}>
        <Text style={styles.h2}>Procedure</Text>
        {result.steps?.map((step: any, i: number) => (
          <View key={i} style={styles.numberedItem}>
            <Text style={styles.number}>{i + 1}.</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.itemTitle}>{step.title}</Text>
              <Text style={styles.itemDesc}>{step.description}</Text>
              <Text style={styles.metaText}>⏱ {formatDuration(step.estimatedDuration || 0)}</Text>
              {step.tips?.map((t: string, k: number) => (
                <Text key={k} style={styles.tipText}>💡 {t}</Text>
              ))}
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

// Minutes Renderer
export function MeetingMinutesRenderer({ result, onCopy }: { result: any; onCopy: (text: string) => void }) {
  const structured = result.structured || result;
  return (
    <View style={styles.noteContainer}>
      <View style={styles.noteHeader}>
        <Text style={styles.noteTitle}>{structured.title || 'Meeting Minutes'}</Text>
        <Text style={styles.metaText}>{new Date(structured.date || Date.now()).toLocaleDateString()}</Text>
      </View>

      {/* Attendees */}
      {structured.attendees?.length > 0 && (
        <View style={styles.noteSection}>
          <Text style={styles.h2}>Attendees</Text>
          <Text style={styles.bodyText}>{structured.attendees.join(', ')}</Text>
        </View>
      )}

      {/* Action Items */}
      {structured.actionItems?.length > 0 && (
        <View style={styles.noteSection}>
          <Text style={styles.h2}>Action Items</Text>
          {structured.actionItems.map((ai: any, i: number) => (
            <View key={i} style={styles.bulletList}>
              <Text style={styles.bulletItem}>
                <Text style={styles.bold}>[ {ai.owner} ]</Text> {ai.task} (by {ai.deadline || 'ASAP'})
              </Text>
            </View>
          ))}
        </View>
      )}

      {/* Decisions */}
      {structured.decisions?.length > 0 && (
        <View style={styles.noteSection}>
          <Text style={styles.h2}>Decisions</Text>
          {structured.decisions.map((d: string, i: number) => (
            <Text key={i} style={styles.bulletItem}>✓ {d}</Text>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  // Clean Note Layout
  noteContainer: {
    paddingVertical: 12, // Minimal vertical padding
    gap: 16,
  },
  noteHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 4,
  },
  noteTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#111827',
    maxWidth: '90%',
  },
  noteSummary: {
    fontSize: 15,
    color: '#4b5563',
    fontStyle: 'italic',
    lineHeight: 22,
  },
  copyBtn: {
    padding: 4,
  },

  // Typography Hierarchy
  h2: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  h3: {
    fontSize: 15,
    fontWeight: '600',
    color: '#374151',
    marginTop: 6,
    marginBottom: 4,
  },
  bodyText: {
    fontSize: 15,
    color: '#374151',
    lineHeight: 24,
  },
  bold: {
    fontWeight: '600',
    color: '#111827',
  },
  metaText: {
    fontSize: 13,
    color: '#6b7280',
    marginTop: 2,
  },

  // Lists & Items
  noteSection: {
    marginBottom: 8,
  },
  subSection: {
    marginBottom: 12,
    paddingLeft: 8,
    borderLeftWidth: 2,
    borderLeftColor: '#e5e7eb',
  },
  bulletList: {
    gap: 6,
  },
  bulletItem: {
    fontSize: 15,
    color: '#374151',
    lineHeight: 22,
  },
  numberedItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginBottom: 12,
  },
  number: {
    fontSize: 15,
    fontWeight: '700',
    color: '#9ca3af',
    width: 20,
  },
  itemTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 2,
  },
  itemDesc: {
    fontSize: 14,
    color: '#4b5563',
    lineHeight: 20,
  },
  tipText: {
    fontSize: 13,
    color: '#059669',
    marginTop: 4,
    fontStyle: 'italic',
  },

  // Special Blocks
  draftBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#f3f4f6',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    marginTop: -8,
    marginBottom: 8,
  },
  draftBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#6b7280',
    letterSpacing: 0.5,
  },
  quoteBlock: {
    backgroundColor: '#f9fafb',
    borderLeftWidth: 3,
    borderLeftColor: '#d1d5db',
    padding: 12,
    borderRadius: 4,
  },
  quoteText: {
    fontSize: 14,
    color: '#4b5563',
    fontFamily: 'monospace',
    lineHeight: 20,
  },
});
