import { DataTypes } from 'sequelize';

export default (sequelize) => {
  return sequelize.define('Notice', {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    title: { type: DataTypes.STRING, allowNull: false },
    message: { type: DataTypes.TEXT, allowNull: false },
    priority: { type: DataTypes.ENUM('alta', 'normal', 'baixa'), allowNull: false, defaultValue: 'normal' },
  });
};
