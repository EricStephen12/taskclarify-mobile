/**
 * AI Functions - Now using improved aiClient with all fixes applied
 * - Usage validation before calls
 * - Retry logic with exponential backoff
 * - Better error handling
 * - Input validation
 * - Improved JSON parsing
 */

import { callGroqAPI, validateInput } from './aiClient';

// Legacy functions kept for compatibility, now using improved client
async function callGroq(systemPrompt: string, userPrompt: string): Promise<string> {
  // This function signature is kept for compatibility but now uses the improved client
  // The actual implementation is in aiClient.ts
  const parsed = await callGroqAPI(systemPrompt, userPrompt);
  return JSON.stringify(parsed); // Return as string for backward compatibility
}

function parseJSON(content: string): any {
  // This function is kept for backward compatibility
  // Actual parsing is done in aiClient.ts with better fallbacks
  try {
    return JSON.parse(content);
  } catch {
    // If it's already an object, return it
    if (typeof content === 'object') return content;
    throw new Error('Invalid JSON format');
  }
}

// EXACT prompts from web app - COMPLETE UPDATE WITH ALL ENHANCEMENTS
function buildAIDetectionPrompt(notes: string): { systemPrompt: string; userPrompt: string } {
  return {
    systemPrompt: `You are an intelligent assistant that analyzes notes and determines their category:

1. PERSONAL - Personal tasks, shopping lists, personal budgets, travel plans, personal to-dos, life planning, buying things for yourself
2. SOFTWARE - Software requirements, feature requests, technical specifications, API designs, system architecture, coding tasks
3. BUSINESS - Business operations, stakeholder meetings, KPIs, ROI analysis, team workflows, quarterly planning, business strategy
4. MARKETING - Marketing campaigns, ads, social media strategy, SEO, content planning, brand awareness, lead generation
5. FINANCIAL - Investment planning, portfolio management, financial analysis, accounting, tax planning, loans, corporate budgets

CRITICAL CLASSIFICATION RULES:
- PERSONAL: Individual/self-focused activities (shopping, rent, salary, personal goals)
- SOFTWARE: Explicitly mentions technical implementation, coding, APIs, databases, software features, programming languages, frameworks, or technical systems
- BUSINESS: Focuses on company operations, team management, workplace collaboration, team dynamics, internal processes, stakeholder management, team workflows, business strategy, meetings, operations, workplace communication, team conflicts, employee relations, team collaboration, or business metrics WITHOUT technical implementation details
- MARKETING: Focuses on campaigns, promotion, advertising, audience engagement, brand awareness, lead generation, social media, content, SEO, or customer acquisition
- FINANCIAL: Focuses on money management, investments, portfolio, financial analysis, accounting, tax, loans, budget, revenue, profit, or corporate finance

ADDITIONAL CLASSIFICATION GUIDELINES:
- Pay special attention to urgency/timeframe constraints (e.g. 'immediate', 'urgent', 'asap', 'right now', 'this week', 'two weeks', 'phased delivery', 'long-term')
- Identify temporal indicators that distinguish immediate fixes vs. long-term solutions (e.g. 'quick fix', 'band-aid solution', 'stopgap measure' vs. 'comprehensive solution', 'strategic initiative', 'long-term plan')
- Identify team dynamics and cultural factors (e.g. 'not their job', 'blame game', team collaboration issues)
- Recognize emotional cues and frustration in the text (e.g. 'frustrated', 'desperate', 'embarrassing', 'look like they're about to cry')
- Note cross-team collaboration needs (e.g. 'talk to X team and Y team')

DISTINCTION RULES:
- If notes mention technical implementation (coding, APIs, databases, software features), classify as SOFTWARE
- If notes focus on business operations, processes, workflows, or strategy WITHOUT technical implementation details, classify as BUSINESS
- If notes mention both business needs AND technical implementation, prioritize based on PRIMARY focus

Look at the PRIMARY INTENT of the notes to classify.

FORMAT RULES:
- PERSONAL → Use personal plan format (budget breakdown, execution steps, constraints)
- SOFTWARE/BUSINESS/MARKETING/FINANCIAL → Use professional requirements format (requirements, user stories, stakeholder questions)

Return ONLY valid JSON, no markdown or extra text.`,
    userPrompt: `Analyze these notes in detail and determine their category (personal, software, business, marketing, or financial).

ANALYSIS PROCESS:
1. Identify key terms and phrases in the notes AND any urgency/timeframe constraints or temporal indicators (e.g. 'immediate', 'urgent', 'asap', 'right now', 'this week', 'two weeks', 'phased delivery', 'long-term', 'quick fix', 'band-aid solution', 'stopgap measure' vs. 'comprehensive solution', 'strategic initiative', 'long-term plan') or team dynamics indicators (e.g. 'not their job', 'blame game', 'team collaboration', 'talk to X team and Y team')
2. Determine the primary intent: Is this about technical implementation, business operations, personal tasks, marketing activities, or financial planning?
3. Look for specific indicators:
   - SOFTWARE: coding, APIs, databases, software features, programming languages, frameworks, technical systems
   - BUSINESS: operations, processes, workflows, stakeholder needs, KPIs, ROI, revenue, profit, business strategy, team management, workplace collaboration, team dynamics, team conflicts, employee relations, workplace communication
   - MARKETING: campaigns, promotion, advertising, audience, brand, social media, SEO, customer acquisition
   - FINANCIAL: investments, portfolio, accounting, tax, loans, budget, revenue, profit, finance
   - PERSONAL: individual activities, shopping, personal goals

CLASSIFICATION:
- If technical implementation details are present (coding, APIs, databases, software features, programming languages, frameworks) → SOFTWARE
- If focused on business operations, team management, workplace collaboration, team dynamics, internal processes, stakeholder management, team workflows, business strategy, workplace communication, team conflicts, employee relations, meetings, operations, KPIs, ROI, revenue, profit WITHOUT technical implementation details → BUSINESS
- If focused on marketing activities (campaigns, promotion, advertising, audience, brand, social media) → MARKETING
- If focused on financial matters (investments, portfolio, accounting, tax, loans, budget, revenue, profit) → FINANCIAL
- If focused on personal tasks (individual activities, shopping, personal goals) → PERSONAL

EXAMPLES:
- "We need to build a login API with JWT authentication" → SOFTWARE (technical implementation)
- "We need to improve our customer onboarding process to increase retention" → BUSINESS (business process without technical details)
- "The vibe in the office has been off between design and marketing teams, we need to fix the collaboration issue" → BUSINESS (team dynamics and workplace collaboration)
- "We need to run a social media campaign to increase brand awareness" → MARKETING
- "We need to analyze our Q3 revenue and expenses" → FINANCIAL
- "I need to buy groceries and schedule a doctor appointment" → PERSONAL

  FIRST: Classify based on the content's primary intent using the above guidelines.
  THEN: Format according to that classification.
  
  IMPORTANT: You must include a 'personalMessage' field in the JSON with a conversational address to the user based on your assigned persona.

  If PERSONAL, return JSON:
  {
    "personalMessage": "Conversational greeting/summary from your persona",
    "detectedType": "personal",
    "taskName": "Clear name for this plan",
    "summary": "2-3 sentence summary",
    "vaguenessLevel": "HIGH" | "MEDIUM" | "LOW",
    "confidenceLevelOfRequirements": "HIGH" | "MEDIUM" | "LOW",
  "budget": { 
    "total": 50000, 
    "currency": "NGN", 
    "categories": [
      {
        "name": "Equipment/Supplies",
        "allocated": 30000,
        "items": [
          { "name": "Gym membership", "amount": 15000, "quantity": 1, "notes": "Monthly fee" },
          { "name": "Running shoes", "amount": 15000, "quantity": 1, "notes": "Good quality for support" }
        ]
      },
      {
        "name": "Free Alternatives",
        "allocated": 0,
        "items": [
          { "name": "Bodyweight workouts", "amount": 0, "quantity": 1, "notes": "YouTube: Chloe Ting, THENX" },
          { "name": "Running/Walking", "amount": 0, "quantity": 1, "notes": "Use Strava or Nike Run Club app" },
          { "name": "Meal tracking", "amount": 0, "quantity": 1, "notes": "MyFitnessPal or Google Fit" }
        ]
      }
    ], 
    "remaining": 20000 
  },
  "executionSteps": [
    { "id": "1", "action": "Start small", "details": "Begin with 3x 20-minute workouts per week", "location": "Home or nearby park", "tips": ["Don't overcommit early", "Consistency beats intensity"], "completed": false },
    { "id": "2", "action": "Track progress", "details": "Use free app to log workouts and meals", "location": "", "tips": ["MyFitnessPal for food", "Google Fit for steps"], "completed": false }
  ],
  "constraints": ["Busy schedule - limited time", "Budget conscious"],
  "checkpoints": ["Week 1: Complete 3 workouts", "Month 1: Establish routine"],
  "timeline": "3-6 months for visible results",
  "unclearPoints": [
    { "id": "UC-001", "issue": "Specific fitness goal unclear", "impact": "Hard to measure progress", "suggestedResolution": "Define target: weight loss, muscle gain, or endurance?" },
    { "id": "UC-002", "issue": "Available equipment unknown", "impact": "Affects workout selection", "suggestedResolution": "List what you have access to" }
  ],
  "risks": [
    { "risk": "Losing motivation after initial excitement", "mitigation": "Find accountability buddy or join fitness community" },
    { "risk": "Injury from overtraining", "mitigation": "Start slow, rest days are essential, proper warm-up" }
  ],
  "implicitExpectations": [
    "Minimal disruption to current daily routine",
    "Results should be noticeable without major lifestyle changes",
    "Progress should be measurable but not require expensive tracking tools"
  ],
  "resources": {
    "time": {
      "available": "HIGH" | "MEDIUM" | "LOW",
      "dailyCommitment": "HIGH" | "MEDIUM" | "LOW",
      "weeklyHours": number
    },
    "support": {
      "accountability": "HIGH" | "MEDIUM" | "LOW",
      "professionalHelp": "HIGH" | "MEDIUM" | "LOW",
      "tools": ["Personal trainer", "Nutritionist", "Fitness app", "Workout partner"]
    },
    "environment": {
      "home": "HOME_GYM" | "OUTDOOR" | "GYM" | "MIXED",
      "equipment": "FULL_GYM" | "BASIC" | "MINIMAL" | "BODYWEIGHT_ONLY"
    },
    "budgetFlexibility": {
      "canAdjust": boolean,
      "emergencyFund": number,
      "monthlyBuffer": number
    }
  },
  "motivation": {
    "primaryDriver": "HEALTH" | "APPEARANCE" | "PERFORMANCE" | "SOCIAL" | "STRESS_RELIEF",
    "intrinsicVsExtrinsic": "INTRINSIC" | "EXTRINSIC" | "MIXED",
    "rewardSystem": ["MILESTONES", "MONETARY", "SOCIAL_RECOGNITION", "HABIT_TRACKING"]
  },
  "lifestyle": {
    "currentActivity": "SEDENTARY" | "LIGHTLY_ACTIVE" | "MODERATELY_ACTIVE" | "VERY_ACTIVE" | "ATHLETIC" | "PROFESSIONAL_DEMANDING",
    "sleepPattern": "EARLY_BIRD" | "NIGHT_OWL" | "INTERMITTENT" | "CONSISTENT",
    "workSchedule": "FLEXIBLE" | "FIXED" | "IRREGULAR" | "SHIFT_WORK" | "REMOTE",
    "dietaryRestrictions": ["NONE", "VEGETARIAN", "VEGAN", "KETO", "PALEO", "GLUTEN_FREE", "DAIRY_FREE", "HALAL", "KOSHER"]
  },
  "barriers": [
    "time": "HIGH" | "MEDIUM" | "LOW",
    "energy": "HIGH" | "MEDIUM" | "LOW", 
    "motivation": "HIGH" | "MEDIUM" | "LOW",
    "knowledge": "HIGH" | "MEDIUM" | "LOW",
    "social": "HIGH" | "MEDIUM" | "LOW",
    "financial": "HIGH" | "MEDIUM" | "LOW",
    "physical": "HIGH" | "MEDIUM" | "LOW"
  ],
  "adaptability": {
    "planType": "RIGID" | "FLEXIBLE" | "ADAPTIVE",
    "adjustmentFrequency": "WEEKLY" | "BIWEEKLY" | "MONTHLY" | "QUARTERLY",
    "contingencyPlans": ["HOME_WORKOUTS", "GYM_ALTERNATIVES", "OUTDOOR_ACTIVITIES"]
  },
  "successMetrics": [
    "healthMarkers": ["WEIGHT", "BODY_FAT", "MUSCLE_GAIN", "ENDURANCE", "FLEXIBILITY", "BLOOD_PRESSURE"],
    "performanceIndicators": ["CONSISTENCY", "PROGRESS_RATE", "STRENGTH_GAINS", "SKILL_ACQUISITION"],
    "qualityOfLife": ["ENERGY_LEVELS", "SLEEP_QUALITY", "STRESS_LEVELS", "SOCIAL_CONNECTION", "WORK_LIFE_BALANCE"]
  ],
  "review": {
    "frequency": "WEEKLY" | "BIWEEKLY" | "MONTHLY" | "QUARTERLY",
    "adjustmentTriggers": ["PLATEAU", "INJURY", "LIFE_CHANGES", "SEASONAL_CHANGES"],
    "supportSystem": ["COACH", "APP_TRACKING", "COMMUNITY", "ACCOUNTABILITY_PARTNER"]
  }
}

  If SOFTWARE, BUSINESS, MARKETING, or FINANCIAL, return JSON:
  {
    "personalMessage": "Conversational greeting/summary from your persona",
    "detectedType": "software" | "business" | "marketing" | "financial",
  "taskName": "Task/project name",
  "summary": "Executive summary",
  "vaguenessLevel": "HIGH" | "MEDIUM" | "LOW",
  "confidenceLevelOfRequirements": "HIGH" | "MEDIUM" | "LOW",
  "priority": "HIGH" | "MEDIUM" | "LOW",
  "estimatedComplexity": "Simple" | "Moderate" | "Complex",
  "executiveSummary": {
    "problemStatement": "Clear description of the core issue",
    "immediateActions": ["Action 1", "Action 2"],
    "timeline": "Overall timeline and key milestones",
    "owners": ["Product Manager", "Tech Lead"]
  },
  "functionalRequirements": [
    { "id": "FR-001", "title": "Core Feature", "description": "What the system must do", "acceptanceCriteria": ["Specific measurable criterion 1", "Specific measurable criterion 2"], "acceptanceCriteriaConfidence": "UNDEFINED" },
    { "id": "FR-002", "title": "Secondary Feature", "description": "Additional functionality", "acceptanceCriteria": ["Criterion 1", "Criterion 2"], "acceptanceCriteriaConfidence": "LOW" }
  ],
  "timePhasedPlan": {
    "phase1": {
      "name": "Immediate Actions",
      "description": "Actions to take right away",
      "timeline": "This week",
      "owners": ["Assigned Owner 1"]
    },
    "phase2": {
      "name": "Short-term Actions",
      "description": "Actions to take next",
      "timeline": "Next 2 weeks",
      "owners": ["Assigned Owner 2"]
    },
    "phase3": {
      "name": "Long-term Actions",
      "description": "Strategic follow-up actions",
      "timeline": "Next month",
      "owners": ["Assigned Owner 3"]
    }
  },
  "technicalRequirements": [
    { "id": "TR-001", "title": "Technical Spec", "description": "Implementation detail" },
    { "id": "TR-002", "title": "Performance", "description": "Performance requirements" }
  ],
  "userStories": [
    { "id": "US-001", "persona": "Paying Customer", "action": "complete checkout securely", "benefit": "I can purchase with confidence" },
    { "id": "US-002", "persona": "Support Agent", "action": "access response templates", "benefit": "I can respond faster to common queries" },
    { "id": "US-003", "persona": "Admin User", "action": "view transaction reports", "benefit": "I can track revenue and identify issues" }
  ],
  "unclearPoints": [
    { "id": "UC-001", "issue": "Specific subscription tiers/pricing not defined", "impact": "Cannot implement billing logic", "suggestedResolution": "Define pricing tiers and features per tier" },
    { "id": "UC-002", "issue": "Target response time not specified", "impact": "Cannot set SLA metrics", "suggestedResolution": "Define acceptable response time (e.g., under 2 hours)" }
  ],
  "questionsForStakeholder": [
    { "id": "Q-001", "question": "What are the current baseline metrics?", "context": "Need baseline to measure improvement", "options": ["Provide current metrics", "Start fresh measurement"] },
    { "id": "Q-002", "question": "What payment methods should be supported?", "context": "Affects integration complexity", "options": ["Cards only", "Cards + Bank Transfer", "All methods including crypto"] }
  ],
  "assumptions": ["Users have stable internet connection", "Team has access to required tools"],
  "outOfScope": ["Multi-currency support (unless specified)", "Refund automation (manual process)", "Mobile app (web only)"],
  "dependencies": ["Payment gateway API access", "Design team availability"],
  "implicitExpectations": [
    "Minimal disruption to existing workflows",
    "No visible delays to other initiatives", 
    "Results should be noticeable without major announcements"
  ],
  "risks": [
    { "risk": "Integration delays with third-party services", "mitigation": "Start integration early, have backup provider" },
    { "risk": "Scope creep from unclear requirements", "mitigation": "Lock requirements before development, change request process" }
  ]
}

Notes to analyze:
${notes}`
  };
}

// Parse response exactly like web app - UPDATED WITH executiveSummary and timePhasedPlan
function parseResponse(parsed: any, taskType?: string): any {
  // If parsed is already an object (from callGroqAPI), use it directly
  // Otherwise, it's a string that needs parsing (backward compatibility)
  const parsedObj = typeof parsed === 'string' ? parseJSON(parsed) : parsed;
  const detectedType = taskType || parsedObj.detectedType || 'software';
  if (detectedType === 'personal') {
    return {
      personalMessage: parsedObj.personalMessage || '',
      detectedType: 'personal',
      taskName: parsedObj.taskName || 'Untitled Plan',
      summary: parsedObj.summary || '',
      vaguenessLevel: parsedObj.vaguenessLevel || 'MEDIUM',
      confidenceLevelOfRequirements: parsedObj.confidenceLevelOfRequirements || 'MEDIUM',
      budget: parsedObj.budget,
      executionSteps: parsedObj.executionSteps || [],
      constraints: parsedObj.constraints || [],
      checkpoints: parsedObj.checkpoints || [],
      timeline: parsedObj.timeline,
      unclearPoints: parsedObj.unclearPoints || [],
      risks: parsedObj.risks || [],
      implicitExpectations: parsedObj.implicitExpectations || []
    };
  }

  return {
    personalMessage: parsedObj.personalMessage || '',
    detectedType: parsedObj.detectedType || 'software',
    taskName: parsedObj.taskName || 'Untitled Task',
    summary: parsedObj.summary || '',
    vaguenessLevel: parsedObj.vaguenessLevel || 'MEDIUM',
    confidenceLevelOfRequirements: parsedObj.confidenceLevelOfRequirements || 'MEDIUM',
    priority: parsedObj.priority || 'MEDIUM',
    estimatedComplexity: parsedObj.estimatedComplexity || 'Moderate',
    executiveSummary: parsedObj.executiveSummary || {
      problemStatement: parsedObj.summary || '',
      immediateActions: [],
      timeline: '',
      owners: []
    },
    timePhasedPlan: parsedObj.timePhasedPlan || {
      phase1: { name: '', description: '', timeline: '', owners: [] },
      phase2: { name: '', description: '', timeline: '', owners: [] },
      phase3: { name: '', description: '', timeline: '', owners: [] }
    },
    functionalRequirements: parsedObj.functionalRequirements || [],
    technicalRequirements: parsedObj.technicalRequirements || [],
    userStories: parsedObj.userStories || [],
    unclearPoints: parsedObj.unclearPoints || [],
    questionsForStakeholder: parsedObj.questionsForStakeholder || [],
    assumptions: parsedObj.assumptions || [],
    outOfScope: parsedObj.outOfScope || [],
    dependencies: parsedObj.dependencies || [],
    risks: parsedObj.risks || [],
    implicitExpectations: parsedObj.implicitExpectations || []
  };
}

export async function formatNotes(notes: string, taskType?: string, personaPrompt?: string, conversationHistory?: Array<{ role: string; content: string }>) {
  // Validate input first
  const validation = validateInput(notes);
  if (!validation.valid) {
    throw new Error(validation.error || 'Invalid input');
  }

  const { systemPrompt, userPrompt } = buildAIDetectionPrompt(notes);
  const finalSystemPrompt = personaPrompt ? `${personaPrompt}\n\n${systemPrompt}` : systemPrompt;
  const parsed = await callGroqAPI(finalSystemPrompt, userPrompt, 8000, conversationHistory || []);
  return parseResponse(parsed, taskType);
}

// Blame-proof docs - Now with input validation and improved error handling
export async function generateBlameProofDocs(input: string, personaPrompt?: string, conversationHistory?: Array<{ role: string; content: string }>) {
  // Validate input first
  const validation = validateInput(input);
  if (!validation.valid) {
    throw new Error(validation.error || 'Invalid input');
  }

  const systemPrompt = `You are a professional communication expert specializing in workplace documentation and blame-proof communication. Your job is to help users create clear, professional documentation that protects them while maintaining positive relationships.

CRITICAL RULES:
- Generate professional, non-confrontational language
- Focus on facts and timelines
- Create actionable items with clear ownership
- Maintain a collaborative tone while documenting everything
- Include specific timestamps and details
- Use placeholders like [Name], [Date], [Time], [Project Name] for customization
- Include CC line suggestions in emails
- Add "Please reply to confirm receipt" for accountability
- Include mitigation suggestions for blockers

Return ONLY valid JSON, no markdown or extra text.`;

  const finalSystemPrompt = personaPrompt ? `${personaPrompt}\n\n${systemPrompt}` : systemPrompt;

  const userPrompt = `Based on this situation, generate blame-proof documentation:

"${input}"

Analyze the situation and create:
1. A professional paper trail email with:
   - Clear subject line
   - CC line with relevant stakeholders
   - Specific placeholders: [Name], [Date], [Time], [Project Name]
   - "Please reply to confirm receipt of this email and the tasks assigned" at the end
2. A structured action plan with immediate, short-term, and long-term actions (each with owner)
3. A timeline tracker of events (use format: "Log actual timestamp when action occurs")
4. A meeting agenda if needed
5. Blockers with mitigation suggestions

Return JSON in this EXACT format:
{
  "personalMessage": "Conversational greeting/summary from your persona",
  "paperTrailEmail": "Subject: [Project Name] - Task Assignment & Timeline Confirmation\\n\\nTo: [Recipient Name]\\nCC: [Manager Name], [Stakeholder Name]\\n\\nHi [Name],\\n\\nFollowing our discussion on [Date], I wanted to document the agreed tasks and timeline:\\n\\n1. [Task 1] - Owner: [Name] - Due: [Date]\\n2. [Task 2] - Owner: [Name] - Due: [Date]\\n3. [Task 3] - Owner: [Name] - Due: [Date]\\n\\nBlockers identified:\\n- [Blocker 1]\\n- [Blocker 2]\\n\\nNext steps:\\n- [Next step 1]\\n- [Next step 2]\\n\\nPlease reply to confirm receipt of this email and the tasks assigned.\\n\\nBest regards,\\n[Your Name]",
  "actionPlan": {
    "immediateActions": ["[Owner]: Action 1 - Due: Today", "[Owner]: Action 2 - Due: Tomorrow"],
    "shortTermActions": ["[Owner]: Action 1 - Due: This week", "[Owner]: Action 2 - Due: Next week"],
    "longTermActions": ["[Owner]: Action 1 - Due: This month", "[Owner]: Action 2 - Due: Next quarter"],
    "blockers": [
      { "blocker": "Blocker description", "mitigation": "How to resolve or work around" }
    ]
  },
  "timelineTracker": [
    { "timestamp": "[Date] [Time] - Log actual timestamp", "event": "What happened", "actor": "Who did it" },
    { "timestamp": "[Date] [Time] - Log actual timestamp", "event": "Next event", "actor": "Who" }
  ],
  "meetingAgenda": {
    "title": "Meeting title",
    "duration": "30 mins",
    "items": [
      { "topic": "Review current status", "duration": "5 mins", "owner": "[Name]" },
      { "topic": "Discuss blockers", "duration": "10 mins", "owner": "[Name]" },
      { "topic": "Assign action items", "duration": "10 mins", "owner": "[Name]" },
      { "topic": "Confirm next steps", "duration": "5 mins", "owner": "All" }
    ],
    "preparation": ["Review previous meeting notes", "Prepare status update", "List blockers and questions"]
  },
  "context": {
    "issue": "Brief issue description",
    "urgency": "low|medium|high|critical",
    "stakeholders": ["[Name 1]", "[Name 2]"],
    "timeline": "Timeline summary"
  }
}`;

  const parsed = await callGroqAPI(finalSystemPrompt, userPrompt, 4000, conversationHistory || []);

  return {
    personalMessage: parsed.personalMessage || '',
    paperTrailEmail: parsed.paperTrailEmail || '',
    actionPlan: {
      immediateActions: parsed.actionPlan?.immediateActions || [],
      shortTermActions: parsed.actionPlan?.shortTermActions || [],
      longTermActions: parsed.actionPlan?.longTermActions || [],
      blockers: parsed.actionPlan?.blockers || []
    },
    timelineTracker: parsed.timelineTracker || [],
    meetingAgenda: {
      title: parsed.meetingAgenda?.title || 'Issue Discussion',
      duration: parsed.meetingAgenda?.duration || '30 mins',
      items: parsed.meetingAgenda?.items || [],
      preparation: parsed.meetingAgenda?.preparation || []
    },
    context: {
      issue: parsed.context?.issue || 'Issue reported',
      urgency: parsed.context?.urgency || 'medium',
      stakeholders: parsed.context?.stakeholders || [],
      timeline: parsed.context?.timeline || 'To be determined'
    }
  };
}

// SOP Generator - Now with input validation and improved error handling
export async function generateSOP(notes: string, personaPrompt?: string, conversationHistory?: Array<{ role: string; content: string }>) {
  // Validate input first
  const validation = validateInput(notes);
  if (!validation.valid) {
    throw new Error(validation.error || 'Invalid input');
  }
  const systemPrompt = `You are an SOP (Standard Operating Procedure) expert. Your job is to transform messy notes about a process into a clear, structured SOP with actionable steps.

CRITICAL RULES:
- Create clear, numbered steps with specific actions
- Include realistic time estimates for each step (in minutes)
- Assign responsible roles/owners for each step (e.g., "HR Manager", "IT Support", "Team Lead")
- Provide helpful tips for each step (2-3 practical tips)
- Use checklist format for steps with multiple sub-items
- Identify any unclear points or missing information
- Focus on practical, actionable guidance
- Keep steps concise but complete
- Include a follow-up/check-in step at the end (e.g., "Day 7 check-in meeting")

Return ONLY valid JSON, no markdown or extra text.`;

  const userPrompt = `Transform these notes into a structured SOP (Standard Operating Procedure).

Analyze the notes and create:
1. A clear name for the SOP
2. A brief summary of what this procedure accomplishes
3. Step-by-step instructions with:
   - Step number
   - Clear title
   - Detailed description (use checklist format for multi-item steps, e.g., "Set up accounts: ☐ Email ☐ Slack ☐ GitHub ☐ Project tools")
   - Responsible role/owner (e.g., "HR Manager", "IT Support", "Hiring Manager")
   - Estimated duration in minutes
   - Helpful tips (2-3 practical tips per step)
4. Any unclear points that need clarification
5. A follow-up step (e.g., "Day 7 check-in meeting" or "Week 1 review")

Return JSON in this EXACT format:
{
  "personalMessage": "Conversational greeting/summary from your persona",
  "name": "Clear SOP name",
  "summary": "2-3 sentence summary of what this procedure accomplishes",
  "steps": [
    {
      "stepNumber": 1,
      "title": "Office Tour & Introduction",
      "description": "Walk new employee through office layout. Show: ☐ Workstation ☐ Break room ☐ Restrooms ☐ Emergency exits ☐ Meeting rooms",
      "owner": "HR Manager",
      "estimatedDuration": 30,
      "tips": ["Introduce to nearby team members", "Point out key contacts", "Provide office map if available"]
    },
    {
      "stepNumber": 2,
      "title": "System & Account Setup",
      "description": "Set up all required accounts: ☐ Email ☐ Slack/Teams ☐ GitHub/GitLab ☐ Project management tool ☐ VPN access",
      "owner": "IT Support",
      "estimatedDuration": 45,
      "tips": ["Have credentials ready beforehand", "Test each login with employee", "Bookmark important links"]
    },
    {
      "stepNumber": 3,
      "title": "Team Introduction & Role Overview",
      "description": "Introduce to direct team members and explain role responsibilities, reporting structure, and immediate priorities",
      "owner": "Hiring Manager",
      "estimatedDuration": 60,
      "tips": ["Schedule 1:1s with key collaborators", "Share team org chart", "Clarify first week expectations"]
    },
    {
      "stepNumber": 4,
      "title": "Day 7 Check-in Meeting",
      "description": "Follow-up meeting to address questions, gather feedback, and ensure smooth onboarding. Review: ☐ Access issues ☐ Questions ☐ Feedback ☐ Next steps",
      "owner": "HR Manager + Hiring Manager",
      "estimatedDuration": 30,
      "tips": ["Prepare feedback form", "Ask about blockers", "Set goals for month 1"]
    }
  ],
  "unclearPoints": ["Specific tools/software to set up", "Training schedule details", "Buddy/mentor assignment"]
}

Notes to transform:
${notes}`;

  const finalSystemPrompt = personaPrompt ? `${personaPrompt}\n\n${systemPrompt}` : systemPrompt;
  const parsed = await callGroqAPI(finalSystemPrompt, userPrompt, 4000, conversationHistory || []);

  const steps = (parsed.steps || []).map((step: any, index: number) => ({
    id: `step - ${index + 1} `,
    stepNumber: step.stepNumber || index + 1,
    title: step.title || `Step ${index + 1} `,
    description: step.description || '',
    owner: step.owner || 'Assigned Owner',
    estimatedDuration: step.estimatedDuration || 10,
    tips: step.tips || [],
    completed: false
  }));

  const totalDuration = steps.reduce((sum: number, step: any) => sum + step.estimatedDuration, 0);

  return {
    id: `sop - ${Date.now()} `,
    personalMessage: parsed.personalMessage || '',
    name: parsed.name || 'Untitled SOP',
    summary: parsed.summary || '',
    totalDuration,
    steps,
    unclearPoints: parsed.unclearPoints || [],
    createdAt: new Date().toISOString()
  };
}

// Transcribe audio - Improved with retry logic
export async function transcribeAudio(audioUri: string): Promise<string> {
  console.log('[Transcribe] Starting transcription for:', audioUri);
  const apiKey = process.env.EXPO_PUBLIC_GROQ_API_KEY;
  if (!apiKey || apiKey.trim() === '') {
    console.error('[Transcribe] API key missing');
    throw new Error('API configuration error. Please contact support.');
  }

  let lastError: Error | null = null;
  const maxRetries = 2;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      console.log(`[Transcribe] Attempt ${attempt + 1}/${maxRetries + 1}`);

      // React Native compatible FormData - use file URI directly
      const formData = new FormData();
      formData.append('file', {
        uri: audioUri,
        type: 'audio/m4a',
        name: 'recording.m4a',
      } as any);
      formData.append('model', 'whisper-large-v3');
      formData.append('response_format', 'json');
      formData.append('language', 'en');

      console.log('[Transcribe] Sending to Groq Whisper API...');
      const transcribeResponse = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'multipart/form-data',
        },
        body: formData,
      });

      console.log('[Transcribe] Response status:', transcribeResponse.status);

      if (!transcribeResponse.ok) {
        const errorText = await transcribeResponse.text();
        console.error('[Transcribe] API error:', transcribeResponse.status, errorText);

        if (attempt < maxRetries && transcribeResponse.status >= 500) {
          await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt) * 1000));
          continue;
        }
        throw new Error(`Transcription failed: ${transcribeResponse.status} - ${errorText}`);
      }

      const data = await transcribeResponse.json();
      console.log('[Transcribe] Success! Text length:', data.text?.length || 0);
      return data.text || '';
    } catch (error: any) {
      console.error('[Transcribe] Error on attempt', attempt + 1, ':', error.message);
      lastError = error;
      if (attempt === maxRetries) {
        throw error;
      }
      await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt) * 1000));
    }
  }

  throw lastError || new Error('Transcription failed after retries');
}

// Meeting Minutes - EXACT from web app - PRESERVED COMPLETELY
export async function generateMeetingMinutes(transcript: string, personaPrompt?: string, conversationHistory?: Array<{ role: string; content: string }>) {
  const nextWeekDate = () => {
    const date = new Date();
    date.setDate(date.getDate() + 7);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const endOfMonthDate = () => {
    const date = new Date();
    date.setMonth(date.getMonth() + 1, 0);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const systemPrompt = `You are an expert meeting minutes assistant.Your job is to extract structured, actionable information from meeting transcripts.

CRITICAL RULES:
  - Extract EVERY action item mentioned, even implied ones
    - SMART OWNER ASSIGNMENT:
  - If someone says "I'll do X" or "John will do X" → assign to that person
    - If someone raises a topic / problem, they likely own the follow - up action
      - If it's a team decision, assign to "Team" not "[Unassigned]"
        - Only use "[Unassigned]" if truly unclear who should own it
          - SPECIFIC DEADLINES:
  - Convert vague terms: "soon" → "Within 3 days", "ASAP" → "Within 24 hours", "next week" → actual date
    - "Before next meeting" → "By next meeting (suggest scheduling)"
      - If no deadline mentioned but urgent, suggest "Within 1 week"
        - Identify key decisions made during the meeting
          - List all attendees / participants mentioned by name
            - Summarize discussion points with context
            - Be specific - never use "[to be determined]" if information exists in the transcript

Return ONLY valid JSON, no markdown or extra text.`;

  const userPrompt = `Extract structured meeting minutes from this transcript:

  "${transcript}"

Return JSON in this EXACT format:
  {
    "personalMessage": "Conversational greeting/summary from your persona",
      "title": "Meeting title based on main topic discussed",
        "date": "${new Date().toISOString().split('T')[0]}",
          "attendees": ["Name1", "Name2"],
            "agendaItems": ["Topic 1", "Topic 2"],
              "discussionPoints": [
                {
                  "topic": "What was discussed",
                  "summary": "Key points and context",
                  "participants": ["Who contributed"]
                }
              ],
                "actionItems": [
                  {
                    "task": "Specific action to take",
                    "owner": "Person responsible (infer from context, use 'Team' for group tasks)",
                    "deadline": "Specific deadline (convert vague terms to concrete timeframes)",
                    "priority": "high|medium|low"
                  }
                ],
                  "decisions": ["Decision 1 that was made", "Decision 2"],
                    "nextSteps": ["Follow-up item 1", "Follow-up item 2"],
                      "keyTakeaways": ["Important point 1", "Important point 2"],
                        "nextMeetingDate": "Suggested follow-up date if actions have deadlines"
  }

OWNER INFERENCE RULES:
  - Person who raised the issue → likely owner of investigation / research tasks
    - Person with relevant expertise mentioned → owner of technical tasks
      - "We need to..." or "Let's..." → assign to "Team" or meeting organizer
        - Budget / cost tasks → assign to person who mentioned budget concerns

DEADLINE CONVERSION:
  - "soon" / "quickly" → "Within 3 days"
    - "ASAP" / "urgent" → "Within 24 hours"
      - "next week" → "${nextWeekDate()}"
        - "end of month" → "${endOfMonthDate()}"
          - "before next meeting" → "By next meeting"
            - No deadline but high priority → "Within 1 week"

Extract ALL action items with smart owner assignment!`;

  const finalSystemPrompt = personaPrompt ? `${personaPrompt}\n\n${systemPrompt}` : systemPrompt;
  const parsed = await callGroqAPI(finalSystemPrompt, userPrompt, 4000, conversationHistory || []);

  const structured = {
    id: `minutes - ${Date.now()} `,
    personalMessage: parsed.personalMessage || '',
    title: parsed.title || 'Meeting Minutes',
    date: parsed.date || new Date().toISOString(),
    attendees: parsed.attendees || [],
    agendaItems: parsed.agendaItems || [],
    discussionPoints: (parsed.discussionPoints || []).map((dp: any) => ({
      topic: dp.topic || '',
      summary: dp.summary || '',
      participants: dp.participants || []
    })),
    actionItems: (parsed.actionItems || []).map((ai: any, idx: number) => ({
      id: `action - ${idx + 1} `,
      task: ai.task || '',
      owner: ai.owner || '[Unassigned]',
      deadline: ai.deadline || undefined,
      status: 'pending',
      priority: ai.priority || 'medium'
    })),
    decisions: parsed.decisions || [],
    nextSteps: parsed.nextSteps || [],
    keyTakeaways: parsed.keyTakeaways || [],
    rawTranscript: transcript,
    createdAt: new Date().toISOString()
  };

  // Generate formatted minutes - USING CONCATENATION TO AVOID TEMPLATE LITERAL ISSUES
  let minutes = '# ' + structured.title + '\n\n';
  minutes += '📅 **Date:** ' + new Date(structured.date).toLocaleDateString() + '\n\n';

  if (structured.attendees.length > 0) {
    minutes += '## 👥 Attendees\n';
    minutes += structured.attendees.map((a: string) => '- ' + a).join('\n') + '\n\n';
  }

  if (structured.actionItems.length > 0) {
    minutes += '## ✅ Action Items\n';
    structured.actionItems.forEach((ai: any, i: number) => {
      minutes += (i + 1) + '. **' + ai.task + '** - ' + ai.owner + ' (' + (ai.deadline || 'No deadline') + ')\n';
    });
    minutes += '\n';
  }

  if (structured.decisions.length > 0) {
    minutes += '## 🎯 Decisions\n';
    minutes += structured.decisions.map((d: string) => '- ✓ ' + d).join('\n') + '\n\n';
  }

  return { minutes, structured };
}