/**
 * scripts/agent-execute.ts - Execute agents manually
 */

import { executeTopicCollector } from '../agents/topic-collector.ts';
import { executeTopicScorer, executeContentWriter, executeReviewer, executePublisher, executeDistributor } from '../agents/agents.ts';

const agentName = process.argv[2];

if (!agentName) {
  console.error('Usage: npm run agent:execute <agent-name>');
  console.error('Available agents: topic-collector, topic-scorer, content-writer, reviewer, publisher, distributor');
  process.exit(1);
}

const agents: Record<string, () => Promise<any>> = {
  'topic-collector': executeTopicCollector,
  'topic-scorer': executeTopicScorer,
  'content-writer': executeContentWriter,
  'reviewer': executeReviewer,
  'publisher': executePublisher,
  'distributor': executeDistributor
};

const agentFn = agents[agentName];
if (!agentFn) {
  console.error(`Unknown agent: ${agentName}`);
  console.error('Available agents:', Object.keys(agents).join(', '));
  process.exit(1);
}

console.log(`🚀 Executing agent: ${agentName}`);

agentFn()
  .then(result => {
    console.log('✅ Agent execution completed');
    console.log(JSON.stringify(result, null, 2));
  })
  .catch(error => {
    console.error('❌ Agent execution failed:', error);
    process.exit(1);
  });