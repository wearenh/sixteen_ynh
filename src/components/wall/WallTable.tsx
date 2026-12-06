import type { ActiveCellId, CellConfig } from "@/lib/wall-config";
import { Frame } from "@/components/wall/frames";
import { GuidePanel, RemotePanel } from "@/components/wall/SidePanels";
import type { ThemeId } from "@/lib/network/themes";

type WallTableProps = {
  cells: Record<ActiveCellId, CellConfig>;
  editMode: boolean;
  onEdit: (id: ActiveCellId) => void;
  theme?: ThemeId;
};

export function WallTable({ cells, editMode, onEdit, theme = "default" }: WallTableProps) {
  return (
    <table className="wall">
      <caption className="sr-only">
        Sixteen-cell video wall. Four videos along the top, four along the bottom, a 2 by 2
        program in the center, and two custom frames on the sides.
      </caption>
      <colgroup>
        <col className="col" />
        <col className="col" />
        <col className="col" />
        <col className="col" />
      </colgroup>
      <tbody>
        <tr className="row-top">
          <td className="cell-1x1">
            <Frame cell={cells[1]} editMode={editMode} onEdit={() => onEdit(1)} theme={theme} />
          </td>
          <td className="cell-1x1">
            <Frame cell={cells[2]} editMode={editMode} onEdit={() => onEdit(2)} theme={theme} />
          </td>
          <td className="cell-1x1">
            <Frame cell={cells[3]} editMode={editMode} onEdit={() => onEdit(3)} theme={theme} />
          </td>
          <td className="cell-1x1">
            <Frame cell={cells[4]} editMode={editMode} onEdit={() => onEdit(4)} theme={theme} />
          </td>
        </tr>
        <tr className="row-mid">
          <td className="cell-side">
            {theme === "retro-1980s" ? (
              <RemotePanel editMode={editMode} onEdit={() => onEdit(5)} />
            ) : (
              <Frame cell={cells[5]} editMode={editMode} onEdit={() => onEdit(5)} theme={theme} />
            )}
          </td>
          <td className="cell-center" colSpan={2}>
            <Frame cell={cells[6]} editMode={editMode} onEdit={() => onEdit(6)} featured theme={theme} />
          </td>
          <td className="cell-side">
            {theme === "retro-1980s" ? (
              <GuidePanel cells={cells} editMode={editMode} onEdit={() => onEdit(8)} />
            ) : (
              <Frame cell={cells[8]} editMode={editMode} onEdit={() => onEdit(8)} theme={theme} />
            )}
          </td>
        </tr>
        <tr className="row-bottom">
          <td className="cell-1x1">
            <Frame cell={cells[13]} editMode={editMode} onEdit={() => onEdit(13)} theme={theme} />
          </td>
          <td className="cell-1x1">
            <Frame cell={cells[14]} editMode={editMode} onEdit={() => onEdit(14)} theme={theme} />
          </td>
          <td className="cell-1x1">
            <Frame cell={cells[15]} editMode={editMode} onEdit={() => onEdit(15)} theme={theme} />
          </td>
          <td className="cell-1x1">
            <Frame cell={cells[16]} editMode={editMode} onEdit={() => onEdit(16)} theme={theme} />
          </td>
        </tr>
      </tbody>
    </table>
  );
}
