import SurgeShell from '../components/SurgeShell'
import { getAccount } from '../api/auth'

export default function ScaffoldPage({ route }) {
  return <SurgeShell route={route} account={getAccount()} />
}
