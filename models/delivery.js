import { DataTypes } from 'sequelize';

export default (sequelize) => {
  return sequelize.define('Delivery', {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    TaskId: { type: DataTypes.INTEGER, allowNull: false },
    InternId: { type: DataTypes.INTEGER, allowNull: false },
    submittedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    filePath: { type: DataTypes.STRING, allowNull: true },
    status: { type: DataTypes.ENUM('submitted', 'graded'), defaultValue: 'submitted' },
    grade: { type: DataTypes.STRING, allowNull: true },
  });
};
