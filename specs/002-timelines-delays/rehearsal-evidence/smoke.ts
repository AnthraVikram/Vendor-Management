// VM-002 step 9: the application's own read code against the migrated development database. Reads only.
import { prisma } from 'C:/Users/ASUS/Documents/Projects/Vendor-Management/api/src/db';
import { buildBoard } from 'C:/Users/ASUS/Documents/Projects/Vendor-Management/api/src/modules/milestones/board';
import { itemInclude, presentItem } from 'C:/Users/ASUS/Documents/Projects/Vendor-Management/api/src/modules/timeline/present';

async function main() {
  await prisma.$executeRawUnsafe('SET SESSION CHARACTERISTICS AS TRANSACTION READ ONLY');
  for (const project of await prisma.project.findMany({ orderBy: { name: 'asc' } })) {
    const board = await buildBoard(project.id);
    console.log(`${project.name}: ${board.progress.done}/${board.progress.total} tasks (${board.progress.percent}%), ` +
      `columns NS ${board.milestones.filter((m) => m.status === 'NOT_STARTED').length} / IP ${board.milestones.filter((m) => m.status === 'IN_PROGRESS').length} / C ${board.milestones.filter((m) => m.status === 'COMPLETED').length}, ` +
      `standalone ${board.standalone_tasks.length}, overdue ${board.summary.overdue_milestones}`);
    for (const milestone of board.milestones) {
      console.log(`  - ${milestone.name}: ${milestone.status} ${milestone.progress.done}/${milestone.progress.total}, target ${milestone.target_date ?? 'none'}${milestone.overdue_days ? `, ${milestone.overdue_days} days overdue` : ''}, vendors ${milestone.vendors.map((v) => v.name).join(', ') || milestone.responsible_kind}`);
    }
    const items = await prisma.timelineItem.findMany({ where: { projectId: project.id }, include: itemInclude });
    const earlier = items.map(presentItem);
    console.log(`  earlier records: ${earlier.length}, all with a board link: ${earlier.every((item) => item.archived || item.converted_to)}`);
  }
  const wardrobes = await prisma.workSchedule.findFirst({ where: { task: 'Wardrobes' }, include: { milestone: true, prices: true } });
  console.log(`Wardrobes schedule: milestone ${wardrobes?.milestone?.name ?? 'none'}, prices ${wardrobes?.prices.length}`);
}

main().finally(() => prisma.$disconnect());
