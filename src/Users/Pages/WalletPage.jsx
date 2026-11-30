import { useCallback, useEffect, useState } from 'react'
import { ArrowDownLeft, ArrowUpRight, Bell, Check, RefreshCw, WalletCards } from 'lucide-react'
import toast from 'react-hot-toast'
import Footer from '../Composants/Footer'
import NavBar from '../Composants/nav'
import { walletService } from '../../services/walletService'

const money = (amount) => `${Number(amount || 0).toLocaleString('fr-FR')} FBu`

export default function WalletPage() {
  const [wallet, setWallet] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadWallet = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const { data } = await walletService.current()
      setWallet(data)
    } catch (requestError) {
      const message = requestError.response?.data?.detail
        || 'Le portefeuille est indisponible. Vérifiez que BU-Market Cash est démarré et configuré.'
      setError(message)
      toast.error(message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { loadWallet() }, [loadWallet])

  useEffect(() => {
    const refreshNotifications = async () => {
      try {
        const { data } = await walletService.current()
        setWallet(data)
      } catch {
        // Keep the current wallet view available while Cash is temporarily offline.
      }
    }
    const timer = window.setInterval(refreshNotifications, 30000)
    return () => window.clearInterval(timer)
  }, [])

  const markNotificationRead = async (notification) => {
    if (notification.is_read) return
    try {
      const { data } = await walletService.markNotificationRead(notification.id)
      setWallet((current) => current && ({
        ...current,
        notifications: current.notifications.map((item) => item.id === data.id ? data : item),
        unread_notification_count: Math.max(0, (current.unread_notification_count || 0) - 1),
      }))
    } catch {
      toast.error('Impossible de mettre la notification à jour.')
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-base-100">
      <NavBar />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <WalletCards className="text-primary" />
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">BU-Market Cash</p>
              <h1 className="text-3xl font-extrabold text-base-content">Mon portefeuille</h1>
            </div>
          </div>
          <button type="button" onClick={loadWallet} disabled={loading} className="btn btn-outline btn-sm gap-2 rounded-xl">
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} /> Actualiser
          </button>
        </div>

        {loading ? (
          <div className="mt-8 h-48 animate-pulse rounded-3xl bg-base-200" />
        ) : error ? (
          <div role="alert" className="mt-8 rounded-2xl border border-error/25 bg-error/5 p-5 text-sm text-base-content">
            <p className="font-semibold">Impossible de charger le solde</p>
            <p className="mt-1 text-base-content/65">{error}</p>
            <button type="button" onClick={loadWallet} className="btn btn-primary btn-sm mt-4 rounded-xl">Réessayer</button>
          </div>
        ) : (
          <>
            <section className="mt-8 overflow-hidden rounded-3xl bg-gradient-to-br from-primary to-orange-700 p-6 text-primary-content shadow-xl sm:p-8">
              <p className="text-sm font-semibold text-white/75">Solde disponible</p>
              <p className="mt-3 text-4xl font-extrabold tracking-tight sm:text-5xl">{money(wallet?.balance)}</p>
              <p className="mt-4 text-xs text-white/70">Mis à jour {wallet?.updated_at ? new Date(wallet.updated_at).toLocaleString('fr-FR') : 'à l’instant'}</p>
            </section>

            <section className="mt-8" aria-labelledby="wallet-notifications-title">
              <div className="flex items-center justify-between gap-3">
                <h2 id="wallet-notifications-title" className="flex items-center gap-2 text-xl font-bold text-base-content">
                  <Bell size={19} className="text-primary" /> Notifications du portefeuille
                </h2>
                {!!wallet?.unread_notification_count && (
                  <span className="badge badge-primary badge-sm">
                    {wallet.unread_notification_count} nouvelle(s)
                  </span>
                )}
              </div>
              {!wallet?.notifications?.length ? (
                <p className="mt-4 rounded-2xl border border-base-300 p-5 text-center text-sm text-base-content/55">
                  Vous recevrez ici une notification à chaque approvisionnement ou débit.
                </p>
              ) : (
                <ul className="mt-4 divide-y divide-base-200 overflow-hidden rounded-2xl border border-base-300 bg-base-100">
                  {wallet.notifications.map((notification) => (
                    <li key={notification.id} className={`flex items-start gap-3 p-4 sm:px-5 ${notification.is_read ? '' : 'bg-primary/5'}`}>
                      <span className={`mt-0.5 grid size-9 shrink-0 place-items-center rounded-xl ${notification.kind === 'credit' ? 'bg-success/10 text-success' : 'bg-primary/10 text-primary'}`}>
                        {notification.kind === 'credit' ? <ArrowDownLeft size={18} /> : <ArrowUpRight size={18} />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold text-base-content">{notification.title}</span>
                        <span className="mt-1 block text-sm text-base-content/70">{notification.message}</span>
                        <span className="mt-1 block text-xs text-base-content/45">{new Date(notification.created_at).toLocaleString('fr-FR')}</span>
                      </span>
                      {!notification.is_read && (
                        <button type="button" onClick={() => markNotificationRead(notification)} className="btn btn-ghost btn-xs shrink-0 gap-1 text-primary" aria-label="Marquer comme lu">
                          <Check size={14} /> Lu
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="mt-8">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-xl font-bold text-base-content">Mouvements récents</h2>
                <span className="text-sm text-base-content/50">{wallet?.transactions?.length || 0} opération(s)</span>
              </div>
              {!wallet?.transactions?.length ? (
                <p className="mt-4 rounded-2xl border border-base-300 p-6 text-center text-sm text-base-content/55">Aucun mouvement pour le moment.</p>
              ) : (
                <ul className="mt-4 divide-y divide-base-200 overflow-hidden rounded-2xl border border-base-300 bg-base-100">
                  {wallet.transactions.map((movement) => {
                    const incoming = Number(movement.signed_amount) > 0
                    return (
                      <li key={movement.id} className="flex items-center gap-3 p-4 sm:px-5">
                        <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${incoming ? 'bg-success/10 text-success' : 'bg-primary/10 text-primary'}`}>
                          {incoming ? <ArrowDownLeft size={19} /> : <ArrowUpRight size={19} />}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold text-base-content">{movement.description}</span>
                          <span className="mt-1 block text-xs text-base-content/50">{new Date(movement.created_at).toLocaleString('fr-FR')}</span>
                        </span>
                        <span className={`shrink-0 text-sm font-bold tabular-nums ${incoming ? 'text-success' : 'text-base-content'}`}>
                          {incoming ? '+' : '−'}{money(Math.abs(Number(movement.signed_amount)))}
                        </span>
                      </li>
                    )
                  })}
                </ul>
              )}
            </section>
          </>
        )}
      </main>
      <Footer />
    </div>
  )
}
