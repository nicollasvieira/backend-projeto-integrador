import { DataTypes } from 'sequelize';

export default (sequelize) => {
  return sequelize.define('TaskAssignment', {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    TaskId: { type: DataTypes.INTEGER, allowNull: false },
    InternId: { type: DataTypes.INTEGER, allowNull: false },
  }, { timestamps: false });
};
