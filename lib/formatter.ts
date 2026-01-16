// Helper functions to format structured results into human-readable text for copying

export function formatClarifyResult(result: any): string {
  try {
    if (result?.detectedType === 'personal') {
      return formatPersonalPlan(result);
    } else {
      return formatProfessionalResult(result);
    }
  } catch (error) {
    console.error('Error in formatClarifyResult:', error);
    return JSON.stringify(result, null, 2);
  }
}

function formatPersonalPlan(result: any): string {
  try {
    let output = '';

    // Add Personal Message (Strategic Summary)
    if (result?.personalMessage) {
      output += `> 💡 ${result.personalMessage}\n\n`;
      output += '---\n\n';
    }

    output += `# ${result?.taskName || 'Untitled'}\n\n`;
    output += `${result?.summary || ''}\n\n`;

    if (result?.budget) {
      output += `## 💰 Budget\n`;
      output += `Total: ${result.budget.currency} ${result.budget.total?.toLocaleString()}\n`;
      if (result.budget.remaining !== undefined) {
        output += `Remaining: ${result.budget.currency} ${result.budget.remaining?.toLocaleString()}\n`;
      }
      output += '\n';
    }

    if (result?.executionSteps?.length > 0) {
      output += `## 📋 Execution Steps\n`;
      result.executionSteps.forEach((step: any, index: number) => {
        output += `${index + 1}. ${step?.action || ''}\n`;
        if (step?.details) output += `   ${step.details}\n`;
        if (step?.location) output += `   Location: ${step.location}\n`;
        if (step?.tips?.length > 0) {
          output += `   Tips: ${step.tips.join(', ')}\n`;
        }
        output += '\n';
      });
    }

    if (result?.constraints?.length > 0) {
      output += `## ⚠️ Constraints\n`;
      result.constraints.forEach((constraint: string) => {
        output += `- ${constraint}\n`;
      });
      output += '\n';
    }

    if (result?.checkpoints?.length > 0) {
      output += `## 🎯 Checkpoints\n`;
      result.checkpoints.forEach((checkpoint: string) => {
        output += `- ${checkpoint}\n`;
      });
      output += '\n';
    }

    if (result?.timeline) {
      output += `## 📅 Timeline\n${result.timeline}\n\n`;
    }

    if (result?.unclearPoints?.length > 0) {
      output += `## ❓ Unclear Points\n`;
      result.unclearPoints.forEach((point: any) => {
        output += `- ${point?.issue || ''}\n`;
        output += `  Impact: ${point?.impact || ''}\n`;
        output += `  Suggested Resolution: ${point?.suggestedResolution || ''}\n\n`;
      });
    }

    if (result?.risks?.length > 0) {
      output += `## ⚠️ Risks\n`;
      result.risks.forEach((risk: any) => {
        output += `- ${risk?.risk || ''}\n`;
        output += `  Mitigation: ${risk?.mitigation || ''}\n\n`;
      });
    }

    return output;
  } catch (error) {
    console.error('Error in formatPersonalPlan:', error);
    return `Personal Plan:\n${JSON.stringify(result, null, 2)}`;
  }
}

function formatProfessionalResult(result: any): string {
  try {
    let output = '';

    // Add Personal Message (Strategic Summary)
    if (result?.personalMessage) {
      output += `> 💡 ${result.personalMessage}\n\n`;
      output += '---\n\n';
    }

    output += `# ${result?.taskName || 'Untitled'}\n\n`;
    output += `${result?.summary || ''}\n\n`;

    if (result?.priority) {
      output += `Priority: ${result.priority}\n`;
    }
    if (result?.estimatedComplexity) {
      output += `Complexity: ${result.estimatedComplexity}\n`;
    }
    output += '\n';

    // Executive Summary
    if (result?.executiveSummary) {
      output += `## 📊 Executive Summary\n`;
      if (result.executiveSummary.problemStatement) {
        output += `Problem: ${result.executiveSummary.problemStatement}\n`;
      }
      if (result.executiveSummary.immediateActions?.length > 0) {
        output += `Immediate Actions:\n`;
        result.executiveSummary.immediateActions.forEach((action: string) => {
          output += `- ${action}\n`;
        });
      }
      if (result.executiveSummary.timeline) {
        output += `Timeline: ${result.executiveSummary.timeline}\n`;
      }
      if (result.executiveSummary.owners?.length > 0) {
        output += `Owners: ${result.executiveSummary.owners.join(', ')}\n`;
      }
      output += '\n';
    }

    // Time-phased Plan
    if (result?.timePhasedPlan) {
      output += `## 📅 Time-phased Plan\n`;
      Object.entries(result.timePhasedPlan).forEach(([phaseKey, phase]: [string, any]) => {
        if (phase?.name) {
          output += `### ${phase.name}\n`;
          if (phase.description) output += `${phase.description}\n`;
          if (phase.timeline) output += `Timeline: ${phase.timeline}\n`;
          if (phase.owners?.length > 0) output += `Owners: ${phase.owners.join(', ')}\n`;
          output += '\n';
        }
      });
    }

    // Functional Requirements
    if (result?.functionalRequirements?.length > 0) {
      output += `## 📋 Functional Requirements\n`;
      result.functionalRequirements.forEach((req: any) => {
        output += `### ${req?.title || 'Untitled'} (${req?.id || 'unknown'})\n`;
        output += `${req?.description || ''}\n`;
        if (req.acceptanceCriteria?.length > 0) {
          output += `Acceptance Criteria:\n`;
          req.acceptanceCriteria.forEach((criteria: string) => {
            output += `- ${criteria}\n`;
          });
        }
        output += '\n';
      });
    }

    // User Stories
    if (result?.userStories?.length > 0) {
      output += `## 👤 User Stories\n`;
      result.userStories.forEach((story: any) => {
        output += `- As a ${story?.persona || 'user'}, I want to ${story?.action || ''} so that ${story?.benefit || ''}\n`;
      });
      output += '\n';
    }

    // Unclear Points
    if (result?.unclearPoints?.length > 0) {
      output += `## ❓ Unclear Points\n`;
      result.unclearPoints.forEach((point: any) => {
        output += `- ${point?.issue || ''}\n`;
        output += `  Impact: ${point?.impact || ''}\n`;
        output += `  Suggested Resolution: ${point?.suggestedResolution || ''}\n\n`;
      });
    }

    // Questions for Stakeholder
    if (result?.questionsForStakeholder?.length > 0) {
      output += `## ❓ Questions for Stakeholder\n`;
      result.questionsForStakeholder.forEach((question: any) => {
        output += `- ${question?.question || ''}\n`;
        output += `  Context: ${question?.context || ''}\n`;
        if (question.options?.length > 0) {
          output += `  Options: ${question.options.join(', ')}\n`;
        }
        output += '\n';
      });
    }

    // Risks
    if (result?.risks?.length > 0) {
      output += `## ⚠️ Risks\n`;
      result.risks.forEach((risk: any) => {
        output += `- ${risk?.risk || ''}\n`;
        output += `  Mitigation: ${risk?.mitigation || ''}\n\n`;
      });
    }

    return output;
  } catch (error) {
    console.error('Error in formatProfessionalResult:', error);
    return `Professional Result:\n${JSON.stringify(result, null, 2)}`;
  }
}

export function formatBlameProofResult(result: any): string {
  try {
    let output = '';

    // Add Personal Message (Strategic Summary)
    if (result?.personalMessage) {
      output += `> 💡 ${result.personalMessage}\n\n`;
      output += '---\n\n';
    }

    if (result?.paperTrailEmail) {
      output += `# 📧 Paper Trail Email\n\n`;
      output += `${result.paperTrailEmail}\n\n`;
    }

    if (result?.actionPlan) {
      output += `# 📋 Action Plan\n\n`;

      if (result.actionPlan.immediateActions?.length > 0) {
        output += `## ⚡ Immediate Actions\n`;
        result.actionPlan.immediateActions.forEach((action: string) => output += `- ${action}\n`);
        output += '\n';
      }

      if (result.actionPlan.shortTermActions?.length > 0) {
        output += `## 📅 Short Term Actions\n`;
        result.actionPlan.shortTermActions.forEach((action: string) => output += `- ${action}\n`);
        output += '\n';
      }

      if (result.actionPlan.longTermActions?.length > 0) {
        output += `## 🔭 Long Term Actions\n`;
        result.actionPlan.longTermActions.forEach((action: string) => output += `- ${action}\n`);
        output += '\n';
      }

      if (result.actionPlan.blockers?.length > 0) {
        output += `## 🚧 Blockers & Mitigations\n`;
        result.actionPlan.blockers.forEach((item: any) => {
          output += `- ${item.blocker || ''}\n`;
          if (item.mitigation) output += `  Mitigation: ${item.mitigation}\n`;
        });
        output += '\n';
      }
    }

    if (result?.meetingAgenda) {
      output += `# 📅 Meeting Agenda: ${result.meetingAgenda.title || 'Discussion'}\n`;
      output += `Duration: ${result.meetingAgenda.duration || '30 mins'}\n\n`;

      if (result.meetingAgenda.items?.length > 0) {
        output += `## Agenda Items\n`;
        result.meetingAgenda.items.forEach((item: any) => {
          output += `- ${item.topic} (${item.duration}) - Owner: ${item.owner}\n`;
        });
        output += '\n';
      }
    }

    if (result?.timelineTracker?.length > 0) {
      output += `# ⏱️ Timeline Context\n`;
      result.timelineTracker.forEach((event: any) => {
        output += `- ${event.timestamp}: ${event.event} (${event.actor})\n`;
      });
    }

    return output;
  } catch (error) {
    console.error('Error in formatBlameProofResult:', error);
    return JSON.stringify(result, null, 2);
  }
}

export function formatSOPResult(result: any): string {
  try {
    let output = '';

    // Add Personal Message (Strategic Summary)
    if (result?.personalMessage) {
      output += `> 💡 ${result.personalMessage}\n\n`;
      output += '---\n\n';
    }

    output += `# ${result?.name || 'Untitled SOP'}\n\n`;
    output += `${result?.summary || ''}\n\n`;
    output += `Total Duration: ${result?.totalDuration || 0} minutes\n\n`;

    if (result?.steps?.length > 0) {
      output += `## 📋 Steps\n`;
      result.steps.forEach((step: any) => {
        output += `### ${step?.stepNumber || ''}. ${step?.title || 'Untitled Step'}\n`;
        output += `${step?.description || ''}\n`;
        output += `Owner: ${step?.owner || 'Unassigned'}\n`;
        output += `Estimated Duration: ${step?.estimatedDuration || 0} minutes\n`;
        if (step?.tips?.length > 0) {
          output += `Tips: ${step.tips.join(', ')}\n`;
        }
        output += '\n';
      });
    }

    if (result?.unclearPoints?.length > 0) {
      output += `## ❓ Unclear Points\n`;
      result.unclearPoints.forEach((point: string) => {
        output += `- ${point}\n`;
      });
      output += '\n';
    }

    return output;
  } catch (error) {
    console.error('Error in formatSOPResult:', error);
    return `SOP Result:\n${JSON.stringify(result, null, 2)}`;
  }
}

export function formatMeetingMinutesResult(result: any): string {
  try {
    if (result?.minutes) {
      return result.minutes;
    }

    // Fallback to structured format if minutes text isn't available
    let output = '';

    // Add Personal Message (Strategic Summary)
    if (result?.personalMessage || result?.structured?.personalMessage) {
      output += `> 💡 ${result?.personalMessage || result?.structured?.personalMessage}\n\n`;
      output += '---\n\n';
    }

    output += `# ${result?.structured?.title || 'Meeting Minutes'}\n\n`;
    output += `📅 Date: ${new Date(result?.structured?.date || new Date()).toLocaleDateString()}\n\n`;

    if (result?.structured?.attendees?.length > 0) {
      output += `## 👥 Attendees\n`;
      result.structured.attendees.forEach((attendee: string) => {
        output += `- ${attendee}\n`;
      });
      output += '\n';
    }

    if (result?.structured?.actionItems?.length > 0) {
      output += `## ✅ Action Items\n`;
      result.structured.actionItems.forEach((item: any, index: number) => {
        output += `${index + 1}. ${item?.task || ''} - ${item?.owner || ''} (${item?.deadline || 'No deadline'})\n`;
      });
      output += '\n';
    }

    if (result?.structured?.decisions?.length > 0) {
      output += `## 🎯 Decisions\n`;
      result.structured.decisions.forEach((decision: string) => {
        output += `- ${decision}\n`;
      });
      output += '\n';
    }

    return output;
  } catch (error) {
    console.error('Error in formatMeetingMinutesResult:', error);
    return `Meeting Minutes:\n${JSON.stringify(result, null, 2)}`;
  }
}

// Main formatter that routes to appropriate formatter based on type
export function formatResultForCopy(result: any, resultType: string): string {
  try {
    let formattedOutput = '';

    switch (resultType) {
      case 'clarify':
        formattedOutput = formatClarifyResult(result);
        break;
      case 'blameproof':
        formattedOutput = formatBlameProofResult(result);
        break;
      case 'sop':
        formattedOutput = formatSOPResult(result);
        break;
      case 'minutes':
        formattedOutput = formatMeetingMinutesResult(result);
        break;
      default:
        formattedOutput = formatClarifyResult(result);
        break;
    }

    // Ensure non-empty result by falling back to JSON
    if (!formattedOutput || !formattedOutput.trim()) {
      return JSON.stringify(result, null, 2);
    }

    return formattedOutput;
  } catch (error) {
    console.error('Error formatting result for copy:', error);
    return JSON.stringify(result, null, 2);
  }
}