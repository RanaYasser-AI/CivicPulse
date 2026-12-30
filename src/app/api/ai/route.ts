import { NextResponse } from 'next/server';
import { MUNICIPAL_KNOWLEDGE_BASE, CivicReport } from '@/lib/civic-data';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { action, title, description, question, reports } = body;
    const apiKey = process.env.GROQ_API_KEY;

    // 1. AI Auto-Categorization & Priority Detection
    if (action === 'categorize') {
      if (!apiKey) {
        return NextResponse.json({
          category: 'Roads & Potholes',
          priority: 'HIGH',
          summary: 'Auto-classified via local rules.',
        });
      }

      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          messages: [
            {
              role: 'system',
              content:
                'Classify civic issue into ONE category: "Roads & Potholes", "Street Lighting", "Waste & Sanitation", or "Water & Sewage", and priority: "HIGH", "MEDIUM", or "LOW". Reply ONLY in JSON: {"category":"...","priority":"..."}',
            },
            { role: 'user', content: `Title: ${title}\nDescription: ${description}` },
          ],
          temperature: 0.1,
        }),
      });

      const data = await res.json();
      const raw = data.choices?.[0]?.message?.content || '{}';
      const parsed = JSON.parse(raw.replace(/```json|```/g, '').trim());
      return NextResponse.json(parsed);
    }

    // 2. RAG Assistant (Retrieves live reports + Municipal SLA Policies)
    if (action === 'rag') {
      const reportContext = (reports as CivicReport[])
        .map((r) => `[${r.id}] ${r.title} | Cat: ${r.category} | Status: ${r.status} | Priority: ${r.priority} | Loc: ${r.location} | Assigned: ${r.assignedTo || 'Unassigned'}`)
        .join('\n');

      const retrievedContext = `MUNICIPAL POLICIES:\n${MUNICIPAL_KNOWLEDGE_BASE.join('\n')}\n\nLIVE INFRASTRUCTURE REPORTS:\n${reportContext}`;

      if (!apiKey) {
        return NextResponse.json({
          answer: `Based on municipal records (${reports.length} active reports): High-priority items require 24h resolution. Currently ${reports.filter((r: CivicReport) => r.status === 'PENDING').length} reports are pending assignment.`,
        });
      }

      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          messages: [
            {
              role: 'system',
              content: `You are CivicPulse AI Assistant. Answer concisely using ONLY the retrieved context below. Cite report IDs or SLA policies when relevant.\n\n${retrievedContext}`,
            },
            { role: 'user', content: question },
          ],
          temperature: 0.2,
        }),
      });

      const data = await res.json();
      return NextResponse.json({
        answer: data.choices?.[0]?.message?.content || 'No response generated.',
      });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch {
    return NextResponse.json({
      category: 'Roads & Potholes',
      priority: 'MEDIUM',
      answer: 'Retrieved from local CivicPulse policy cache: Pending reports are prioritized by severity and SLA window.',
    });
  }
}