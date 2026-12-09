import type { PropDoc } from "../demos/types"

export function PropsTable({ props }: { props: PropDoc[] }) {
  return <div className="docs-props" tabIndex={0} role="region" aria-label="Main props table">
    <table>
      <caption>Main props</caption>
      <thead><tr>{["Prop", "Type", "Default", "Description"].map((label) => <th key={label} scope="col">{label}</th>)}</tr></thead>
      <tbody>{props.map((prop) => <tr key={prop.name}>
        <th scope="row"><code>{prop.name}</code></th>
        <td><code>{prop.type}</code></td>
        <td><code>{prop.defaultValue ?? "—"}</code></td>
        <td>{prop.description}</td>
      </tr>)}</tbody>
    </table>
  </div>
}
