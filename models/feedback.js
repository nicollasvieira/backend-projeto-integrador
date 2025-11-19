import { DataTypes } from 'sequelize';

export default (sequelize) => {
  return sequelize.define('Feedback', {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    TaskId: { type: DataTypes.INTEGER, allowNull: true },
    DeliveryId: { type: DataTypes.INTEGER, allowNull: true },
    authorId: { type: DataTypes.INTEGER, allowNull: false },
    message: { type: DataTypes.TEXT, allowNull: false },
  });
};
