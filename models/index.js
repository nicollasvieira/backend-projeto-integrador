import { Sequelize } from 'sequelize';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath = process.env.SQLITE_FILE || path.join(__dirname, '..', 'database.sqlite');

export const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: dbPath,
  logging: false,
});

import defineUser from './user.js';
import defineIntern from './intern.js';
import defineTask from './task.js';
import defineTaskAssignment from './taskAssignment.js';
import defineDelivery from './delivery.js';
import defineFeedback from './feedback.js';
import defineDocument from './document.js';
import defineNotice from './notice.js';
import defineNoticeRead from './noticeRead.js';

export const User = defineUser(sequelize);
export const Intern = defineIntern(sequelize);

export const Task = defineTask(sequelize);
export const TaskAssignment = defineTaskAssignment(sequelize);
export const Delivery = defineDelivery(sequelize);
export const Feedback = defineFeedback(sequelize);
export const Document = defineDocument(sequelize);
export const Notice = defineNotice(sequelize);
export const NoticeRead = defineNoticeRead(sequelize);

// Associations
// Tasks created by a User (director)
User.hasMany(Task, { foreignKey: 'createdBy', as: 'createdTasks' });
Task.belongsTo(User, { foreignKey: 'createdBy', as: 'creator' });

// Many-to-many: Tasks assigned to Interns
Task.belongsToMany(Intern, { through: TaskAssignment, foreignKey: 'TaskId', otherKey: 'InternId' });
Intern.belongsToMany(Task, { through: TaskAssignment, foreignKey: 'InternId', otherKey: 'TaskId' });

// Deliveries
Task.hasMany(Delivery, { foreignKey: 'TaskId' });
Delivery.belongsTo(Task, { foreignKey: 'TaskId' });
Intern.hasMany(Delivery, { foreignKey: 'InternId' });
Delivery.belongsTo(Intern, { foreignKey: 'InternId' });

// Feedback
Feedback.belongsTo(Task, { foreignKey: 'TaskId' });
Feedback.belongsTo(Delivery, { foreignKey: 'DeliveryId' });
Feedback.belongsTo(User, { foreignKey: 'authorId' });

// Documents
Document.belongsTo(User, { foreignKey: 'uploaderId' });

// Notices
Notice.hasMany(NoticeRead, { foreignKey: 'NoticeId', as: 'reads' });
NoticeRead.belongsTo(Notice, { foreignKey: 'NoticeId' });
NoticeRead.belongsTo(Intern, { foreignKey: 'InternId' });


// relations (if needed)
