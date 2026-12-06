import styles from './EquipmentList.module.scss';

interface EquipmentListProps {
  equipment: string[];
}

// Required equipment, e.g. "Mixer" or "Auflaufform"; looks like the ingredient list
export function EquipmentList({ equipment }: EquipmentListProps) {
  return (
    <div className={styles.equipment}>
      <h2>Benötigtes Zubehör</h2>
      <table>
        <tbody>
          {equipment.map((item, index) => (
            <tr key={index}>
              <td>{item}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
