import { DataTypes } from 'sequelize';

export default (sequelize) => {
  return sequelize.define('NoticeRead', {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    NoticeId: { type: DataTypes.INTEGER, allowNull: false },
    InternId: { type: DataTypes.INTEGER, allowNull: false },
    readAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
  }, { timestamps: false });
};
