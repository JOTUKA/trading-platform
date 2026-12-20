import { CONTRACT_INFO, fmtX } from "./content";

export default function ContractTable({ contracts }) {
  return (
    <div className="scroll-x">
      <table className="table-site">
        <thead>
          <tr><th>Contract</th><th>You win if</th><th>Chance of winning</th><th>Payout per 1 staked</th></tr>
        </thead>
        <tbody>
          {contracts.map((c) => {
            const i = CONTRACT_INFO[c.type];
            const range = c.minMultiplier === c.maxMultiplier ? fmtX(c.minMultiplier) : `${fmtX(c.minMultiplier)} to ${fmtX(c.maxMultiplier)}`;
            return (
              <tr key={c.type}>
                <td><strong>{i.name}</strong></td>
                <td>{i.wins}</td>
                <td>{i.chance}</td>
                <td>{range}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
