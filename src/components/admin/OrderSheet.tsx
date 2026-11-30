'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Ban, BadgeCheck, Check, ChevronLeft, ChevronRight, Copy, CreditCard, FileText, Gift, MapPin, MessageCircle, Phone, Printer, StickyNote, Truck } from 'lucide-react';
import { GOVERNORATES, BRAND } from '@/config/brand';
import { useLang } from '@/context/LangContext';
import { productById, sizeOf } from '@/data/catalog';
import { BoxArt, boxNames } from '@/components/box/BoxArt';
import { boxHex } from '@/lib/box';
import { ORDER_FLOW, ORDER_STATUS, ORDER_STEP_COPY, PAY_METHOD, PAY_STATUS } from '@/lib/labels';
import { cn, EASE } from '@/lib/utils';
import { useStore, type Order } from '@/store/store';
import { Avatar, Modal, Sheet, useToast } from '@/components/ui';
import { escapeHtml, memberName, NEXT_ACTION, nextStatus, waLink } from './format';
import { ChannelTag, Confirm, Ltr, MethodTag, NewTag, OrderPill, PayPill, Thumb } from './kit';

export function waMessage(o: Order) {
  const total = `${o.total.toLocaleString('en')} ج.م`;
  const lines = [`أهلاً ${o.name} 👋`, `معاك فريق فورمتك بخصوص طلبك رقم ${o.id} (${total}).`, ORDER_STEP_COPY[o.status].ar];
  if (o.pay.status === 'awaiting') lines.push('محتاجين نتأكد من التحويل، ابعتلنا سكرين التحويل لو سمحت 🙏');
  if (o.pay.status === 'unpaid' && o.pay.method === 'fawry' && o.pay.ref) lines.push(`كود الدفع في فوري: ${o.pay.ref}`);
  return lines.join('\n');
}

function itemMeta(it: Order['items'][number], n: (l: { ar: string; en: string }) => string) {
  const p = productById(it.pid);
  if (!p) return { name: it.pid, variant: '', img: undefined as string | undefined, hex: undefined as string | undefined };
  const size = sizeOf(p, it.size);
  const fl = p.flavors?.find((f) => f.id === it.flavor);
  if (it.box) return { name: n(p.name), variant: `« ${it.box.name || 'FORMETAK'} » · ${boxNames(it.box.picks, n).join(' + ')}`, img: p.img, hex: boxHex(it.box.color) };
  return { name: n(p.name), variant: [n(size.label), fl ? n(fl.name) : ''].filter(Boolean).join(' · '), img: p.img, hex: fl?.hex };
}

export function OrderSheet({ id, onClose }: { id: string | null; onClose: () => void }) {
  const { s, ready, setOrderStatus } = useStore();
  const { t } = useLang();
  const toast = useToast();
  const [cancelOpen, setCancelOpen] = useState(false);
  const [invoice, setInvoice] = useState(false);
  const o = ready && id ? s.orders.find((x) => x.id === id) : undefined;
  // keep the last order around so the modals can finish their exit animation
  const last = useRef<Order | undefined>(undefined);
  if (o) last.current = o;
  const mo = o ?? last.current;
  useEffect(() => {
    setCancelOpen(false);
    setInvoice(false);
  }, [id]);
  return (
    <>
    <Sheet
      open={!!o}
      onClose={onClose}
      wide
      title={
        o ? (
          <span className="flex items-center gap-2">
            {t('طلب', 'Order')} <Ltr>{o.id}</Ltr>
          </span>
        ) : (
          ''
        )
      }
      footer={o ? <Actions o={o} onCancel={() => setCancelOpen(true)} onInvoice={() => setInvoice(true)} /> : undefined}
    >
      {o && <Body o={o} />}
    </Sheet>
    {mo && (
      <>
        <Confirm
          open={cancelOpen && !!o}
          onClose={() => setCancelOpen(false)}
          danger
          title={t(`إلغاء الطلب ${mo.id}؟`, `Cancel order ${mo.id}?`)}
          body={t('المخزون هيرجع، والنقاط هتتشال من العميل، ولو كان مدفوع هيتسجل كمسترد.', 'Stock goes back, the customer loses the points, and paid orders are marked refunded.')}
          confirmLabel={t('أيوه، الغي الطلب', 'Yes, cancel it')}
          onConfirm={() => {
            setOrderStatus(mo.id, 'cancelled');
            toast(t('الطلب اتلغى', 'Order cancelled'));
          }}
        />
        <InvoiceModal o={mo} open={invoice && !!o} onClose={() => setInvoice(false)} />
      </>
    )}
    </>
  );
}

function Body({ o }: { o: Order }) {
  const { t, n, money, date, lang } = useLang();
  const { memberById, newOrderIds, markOrderSeen } = useStore();
  const toast = useToast();
  const m = memberById(o.mid);
  const isNew = newOrderIds.includes(o.id);
  // opening an order clears its own NEW glow (after a beat, so the tag is still seen)
  useEffect(() => {
    if (!isNew) return;
    const id = setTimeout(() => markOrderSeen(o.id), 1500);
    return () => clearTimeout(id);
  }, [isNew, o.id, markOrderSeen]);
  const idx = ORDER_FLOW.indexOf(o.status);
  const cancelled = o.status === 'cancelled';
  const dt = (iso: string) => date(iso, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

  return (
    <div className="space-y-6">
      {/* status head */}
      <div className="flex flex-wrap items-center gap-2">
        <OrderPill status={o.status} />
        <PayPill status={o.pay.status} />
        <ChannelTag channel={o.channel} />
        {newOrderIds.includes(o.id) && <NewTag />}
        <span className="ms-auto text-caption text-subtle">{dt(o.createdAt)}</span>
      </div>

      {/* stepper */}
      {cancelled ? (
        <div className="flex items-center gap-3 rounded-2xl border border-red/30 bg-red/[0.06] p-3.5 text-small text-red">
          <Ban size={16} /> {t('الطلب ده اتلغى. المخزون رجع والنقاط اتشالت.', 'This order was cancelled. Stock was returned and points removed.')}
        </div>
      ) : (
        <div className="rounded-2xl border border-line bg-inset p-4">
          <div className="flex items-center">
            {ORDER_FLOW.map((st, i) => (
              <div key={st} className={cn('flex items-center', i < ORDER_FLOW.length - 1 && 'flex-1')}>
                <motion.span
                  initial={false}
                  animate={{ scale: i === idx ? 1.12 : 1 }}
                  className={cn(
                    'flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-[0.7rem] font-bold',
                    i <= idx ? 'border-volt bg-volt text-on-volt' : 'border-line-strong text-subtle',
                    i === idx && 'shadow-volt',
                  )}
                >
                  {i < idx ? <Check size={13} strokeWidth={3} /> : <span className="num">{i + 1}</span>}
                </motion.span>
                {i < ORDER_FLOW.length - 1 && (
                  <span className="mx-1 h-[2px] flex-1 overflow-hidden rounded-full bg-line-strong">
                    <motion.span className="block h-full bg-volt" initial={false} animate={{ width: i < idx ? '100%' : '0%' }} transition={{ duration: 0.6, ease: EASE }} />
                  </span>
                )}
              </div>
            ))}
          </div>
          <div className="mt-2.5 text-small font-semibold text-ink">{n(ORDER_STEP_COPY[o.status])}</div>
        </div>
      )}

      {/* items */}
      <section>
        <h3 className="mb-2.5 text-small font-bold text-muted">
          {t('المنتجات', 'Items')} <span className="num text-subtle">({o.items.reduce((k, it) => k + it.qty, 0)})</span>
        </h3>
        <ul className="divide-y divide-line rounded-2xl border border-line">
          {o.items.map((it, i) => {
            const meta = itemMeta(it, n);
            return (
              <li key={i} className="flex items-center gap-3 p-3">
                {it.box ? <BoxArt picks={it.box.picks} color={it.box.color} name={it.box.name} small className="h-14 w-14 shrink-0 rounded-xl" /> : <Thumb src={meta.img} className="h-14 w-14" />}
                <div className="min-w-0 flex-1">
                  <div className="truncate text-small font-semibold text-ink">{meta.name}</div>
                  {it.box ? (
                    <div className="mt-1 space-y-1">
                      <div className="flex items-center gap-1.5 text-caption text-subtle">
                        <span className="h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-line-strong" style={{ background: boxHex(it.box.color) }} />
                        {t('الاسم على البوكس', 'Name on box')}: <span className="font-bold text-ink">{it.box.name || 'FORMETAK'}</span>
                      </div>
                      <ul className="space-y-0.5 text-caption text-muted">
                        {boxNames(it.box.picks, n).map((x, k) => (
                          <li key={k} className="flex items-center gap-1.5">
                            <span className="h-3 w-3 shrink-0 rounded-[3px] border border-line-strong" aria-hidden />
                            {x}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : (
                    <div className="mt-0.5 flex items-center gap-1.5 truncate text-caption text-subtle">
                      {meta.hex && <span className="h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-line-strong" style={{ background: meta.hex }} />}
                      {meta.variant}
                    </div>
                  )}
                </div>
                <div className="shrink-0 text-end">
                  <div className="num text-small text-ink">{money(it.price * it.qty)}</div>
                  <div className="text-caption text-subtle">
                    {money(it.price)} × <Ltr>{it.qty}</Ltr>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
        <dl className="mt-3 space-y-1.5 px-1 text-small">
          <div className="flex justify-between text-muted">
            <dt>{t('المجموع', 'Subtotal')}</dt>
            <dd className="num">{money(o.subtotal)}</dd>
          </div>
          {o.discount > 0 && (
            <div className="flex justify-between text-ok">
              <dt>
                {t('خصم', 'Discount')} {o.coupon && <Ltr className="rounded bg-ok/10 px-1 text-[0.7rem]">{o.coupon}</Ltr>}
              </dt>
              <dd className="num">−{money(o.discount)}</dd>
            </div>
          )}
          <div className="flex justify-between text-muted">
            <dt>{t('الشحن', 'Delivery')}</dt>
            <dd className="num">{o.shipping ? money(o.shipping) : t('مجاني', 'Free')}</dd>
          </div>
          <div className="flex justify-between border-t border-line pt-2 text-[1rem] font-bold text-ink">
            <dt>{t('الإجمالي', 'Total')}</dt>
            <dd className="num text-volt">{money(o.total)}</dd>
          </div>
          {o.points > 0 && <div className="text-end text-caption text-subtle">{t(`+${o.points} نقطة للعميل`, `+${o.points} points earned`)}</div>}
        </dl>
      </section>

      {/* customer + address */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-line p-3.5">
          <div className="mb-2.5 text-caption font-bold text-subtle">{t('العميل', 'Customer')}</div>
          <div className="flex items-center gap-2.5">
            <Avatar m={m ?? { name: o.name, hue: 80 }} size={36} />
            <div className="min-w-0">
              <Link href={`/admin/customers?m=${o.mid}`} className="block truncate text-small font-semibold text-ink hover:text-volt">
                {m ? memberName(m, lang) : o.name}
              </Link>
              <a href={`tel:${o.phone}`} className="flex items-center gap-1 text-caption text-muted hover:text-ink">
                <Phone size={11} /> <Ltr>{o.phone}</Ltr>
              </a>
            </div>
          </div>
        </div>
        <div className="rounded-2xl border border-line p-3.5">
          <div className="mb-2.5 text-caption font-bold text-subtle">{t('العنوان', 'Address')}</div>
          <div className="flex gap-2 text-small text-ink">
            <MapPin size={14} className="mt-1 shrink-0 text-volt" />
            <div className="min-w-0">
              <div className="font-semibold">
                {n(GOVERNORATES[o.gov] ?? GOVERNORATES[0])} · {o.city}
              </div>
              <div className="text-caption text-muted">{o.address}</div>
            </div>
          </div>
        </div>
        {(o.note || o.gift) && (
          <div className="flex flex-wrap gap-2 sm:col-span-2">
            {o.gift && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-volt/10 px-2.5 py-1 text-caption font-semibold text-volt">
                <Gift size={12} /> {t('مغلف هدية', 'Gift wrapped')}
              </span>
            )}
            {o.note && (
              <span className="inline-flex min-w-0 items-start gap-1.5 rounded-2xl bg-raised px-3 py-1.5 text-caption text-muted">
                <StickyNote size={12} className="mt-0.5 shrink-0" /> {o.note}
              </span>
            )}
          </div>
        )}
      </section>

      {/* payment */}
      <section className="rounded-2xl border border-line p-3.5">
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <span className="text-caption font-bold text-subtle">{t('الدفع', 'Payment')}</span>
          <PayPill status={o.pay.status} />
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-small">
          <MethodTag method={o.pay.method} full />
          {o.pay.last4 && (
            <span className="inline-flex items-center gap-1.5 text-muted">
              <CreditCard size={13} /> <Ltr>•••• {o.pay.last4}</Ltr>
            </span>
          )}
          {o.pay.ref && (
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(o.pay.ref!).catch(() => {});
                toast(t('اتنسخ الرقم المرجعي', 'Reference copied'));
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-line-strong px-2 py-0.5 text-muted hover:border-ink hover:text-ink"
            >
              <span className="text-caption">{o.pay.method === 'fawry' ? t('كود فوري', 'Fawry code') : t('مرجع', 'Ref')}</span>
              <Ltr className="text-ink">{o.pay.ref}</Ltr>
              <Copy size={11} />
            </button>
          )}
          {o.pay.paidAt && <span className="text-caption text-subtle">{t('اتدفع', 'Paid')} {dt(o.pay.paidAt)}</span>}
        </div>
      </section>

      {/* timeline */}
      <section>
        <h3 className="mb-2.5 text-small font-bold text-muted">{t('سجل الطلب', 'Timeline')}</h3>
        <ol className="relative space-y-3 ps-5 before:absolute before:inset-y-1 before:start-[5px] before:w-px before:bg-line-strong">
          {[...o.timeline].reverse().map((e, i) => (
            <li key={`${e.s}-${e.at}`} className="relative">
              <span className={cn('absolute -start-5 top-1.5 h-[11px] w-[11px] rounded-full border-2 border-canvas', i === 0 ? (e.s === 'cancelled' ? 'bg-red' : 'bg-volt') : 'bg-line-strong')} />
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <span className={cn('text-small font-semibold', i === 0 ? 'text-ink' : 'text-muted')}>{n(ORDER_STATUS[e.s].label)}</span>
                <span className="text-caption text-subtle">{dt(e.at)}</span>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

function Actions({ o, onCancel, onInvoice }: { o: Order; onCancel: () => void; onInvoice: () => void }) {
  const { t, n, dir } = useLang();
  const { setOrderStatus, setPayStatus } = useStore();
  const toast = useToast();
  const next = nextStatus(o.status);
  const Arrow = dir === 'rtl' ? ChevronLeft : ChevronRight;

  const payAction =
    o.status === 'cancelled'
      ? null
      : o.pay.status === 'awaiting'
        ? { label: t('تأكيد التحويل', 'Verify transfer'), done: t('التحويل اتأكد ✅', 'Transfer verified ✅') }
        : o.pay.status === 'unpaid'
          ? { label: t('اتدفع', 'Mark paid'), done: t('اتسجل كمدفوع', 'Marked as paid') }
          : o.pay.status === 'cod'
            ? { label: t('اتحصّل كاش', 'Cash collected'), done: t('الكاش اتحصّل', 'Cash collected') }
            : null;

  return (
    <div className="space-y-2.5">
      <div className="flex gap-2">
        {next && (
          <button
            type="button"
            onClick={() => {
              setOrderStatus(o.id, next);
              toast(`${o.id} · ${n(ORDER_STATUS[next].label)}`);
            }}
            className="btn-volt h-11 flex-1 py-0"
          >
            {next === 'shipped' ? <Truck size={16} /> : <Check size={16} strokeWidth={2.6} />}
            {n(NEXT_ACTION[next]!)}
            <Arrow size={15} className="opacity-60" />
          </button>
        )}
        {payAction && (
          <button
            type="button"
            onClick={() => {
              setPayStatus(o.id, 'paid');
              toast(payAction.done);
            }}
            className={cn('h-11 py-0', next ? 'btn-dark' : 'btn-volt flex-1')}
          >
            <BadgeCheck size={16} /> {payAction.label}
          </button>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        <a href={waLink(o.phone, waMessage(o))} target="_blank" rel="noopener noreferrer" className="btn h-10 flex-1 bg-wa/15 py-0 text-[0.82rem] text-wa hover:bg-wa/25">
          <MessageCircle size={15} /> {t('واتساب', 'WhatsApp')}
        </a>
        <button type="button" onClick={onInvoice} className="btn-ghost h-10 flex-1 py-0 text-[0.82rem]">
          <FileText size={15} /> {t('الفاتورة', 'Invoice')}
        </button>
        {o.status !== 'cancelled' && o.status !== 'delivered' && (
          <button type="button" onClick={onCancel} className="btn h-10 flex-1 border border-red/30 py-0 text-[0.82rem] text-red hover:bg-red/10">
            <Ban size={15} /> {t('إلغاء', 'Cancel')}
          </button>
        )}
      </div>
    </div>
  );
}

/* ---------------- invoice (print view, rendered in an inert iframe) ---------------- */
function InvoiceModal({ o, open, onClose }: { o: Order; open: boolean; onClose: () => void }) {
  const { t } = useLang();
  const lang = useLang();
  const frame = useRef<HTMLIFrameElement>(null);
  const html = open ? invoiceHtml(o, lang) : '';
  return (
    <Modal open={open} onClose={onClose} title={t('الفاتورة', 'Invoice')} size="lg">
      <div className="overflow-hidden rounded-2xl bg-white ring-1 ring-line">
        <iframe ref={frame} title="invoice" srcDoc={html} sandbox="allow-same-origin allow-modals" className="h-[60svh] w-full bg-white" />
      </div>
      <div className="mt-4 flex gap-2">
        <button type="button" onClick={() => frame.current?.contentWindow?.print()} className="btn-volt flex-1">
          <Printer size={16} /> {t('اطبع', 'Print')}
        </button>
        <button type="button" onClick={onClose} className="btn-ghost">
          {t('إغلاق', 'Close')}
        </button>
      </div>
    </Modal>
  );
}

function invoiceHtml(o: Order, L: ReturnType<typeof useLang>) {
  const { t, n, money, date, lang, dir } = L;
  const e = escapeHtml;
  const rows = o.items
    .map((it) => {
      const meta = itemMeta(it, n);
      return `<tr><td><b>${e(meta.name)}</b><div class="mute">${e(meta.variant)}</div></td><td class="c">${it.qty}</td><td class="r">${e(money(it.price))}</td><td class="r">${e(money(it.price * it.qty))}</td></tr>`;
    })
    .join('');
  const line = (k: string, v: string, cls = '') => `<tr class="${cls}"><td>${e(k)}</td><td class="r">${e(v)}</td></tr>`;
  return `<!doctype html><html lang="${lang}" dir="${dir}"><head><meta charset="utf-8"><title>${e(o.id)}</title><style>
*{box-sizing:border-box}body{margin:0;padding:32px;font:14px/1.6 "Segoe UI",Tahoma,Arial,sans-serif;color:#111;background:#fff}
.top{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid #111;padding-bottom:16px;margin-bottom:20px}
.brand{font-size:26px;font-weight:900}.brand span{display:inline-block;background:#d6ec1f;padding:0 8px;border-radius:6px}
.mute{color:#666;font-size:12px}h2{margin:0;font-size:18px}.grid{display:flex;gap:24px;margin-bottom:20px}.grid>div{flex:1}
table{width:100%;border-collapse:collapse}th{font-size:12px;color:#666;text-align:start;border-bottom:1px solid #ddd;padding:8px 6px}
td{padding:10px 6px;border-bottom:1px solid #eee;vertical-align:top}.c{text-align:center}.r{text-align:end;white-space:nowrap}
.tot{width:280px;margin-inline-start:auto;margin-top:14px}.tot td{border:0;padding:4px 6px}.big td{font-size:17px;font-weight:800;border-top:2px solid #111;padding-top:8px}
.ltr{direction:ltr;unicode-bidi:isolate}.foot{margin-top:28px;padding-top:12px;border-top:1px dashed #bbb;font-size:12px;color:#777;text-align:center}
@media (max-width:520px){body{padding:18px}.grid{flex-direction:column;gap:12px}.tot{width:100%}}
@media print{body{padding:0}}
</style></head><body>
<div class="top"><div><div class="brand"><span>${e(n(BRAND.name))}</span></div><div class="mute">${e(n(BRAND.tagline))}</div><div class="mute">${e(n(BRAND.city))}</div></div>
<div style="text-align:end"><h2>${e(t('فاتورة', 'Invoice'))}</h2><div class="ltr"><b>${e(o.id)}</b></div><div class="mute">${e(date(o.createdAt, { day: 'numeric', month: 'long', year: 'numeric' }))}</div></div></div>
<div class="grid"><div><div class="mute">${e(t('العميل', 'Bill to'))}</div><b>${e(o.name)}</b><div class="ltr">${e(o.phone)}</div></div>
<div><div class="mute">${e(t('عنوان التوصيل', 'Ship to'))}</div><b>${e(n(GOVERNORATES[o.gov] ?? GOVERNORATES[0]))} · ${e(o.city)}</b><div>${e(o.address)}</div></div>
<div><div class="mute">${e(t('الدفع', 'Payment'))}</div><b>${e(n(PAY_METHOD[o.pay.method].label))}</b><div>${e(n(PAY_STATUS[o.pay.status].label))}</div></div></div>
<table><thead><tr><th>${e(t('المنتج', 'Item'))}</th><th class="c">${e(t('الكمية', 'Qty'))}</th><th class="r">${e(t('السعر', 'Price'))}</th><th class="r">${e(t('الإجمالي', 'Total'))}</th></tr></thead><tbody>${rows}</tbody></table>
<table class="tot">${line(t('المجموع', 'Subtotal'), money(o.subtotal))}${o.discount ? line(`${t('خصم', 'Discount')}${o.coupon ? ` (${o.coupon})` : ''}`, `−${money(o.discount)}`) : ''}${line(t('الشحن', 'Delivery'), o.shipping ? money(o.shipping) : t('مجاني', 'Free'))}${line(t('الإجمالي', 'Total'), money(o.total), 'big')}</table>
<div class="foot">${e(t('فاتورة تجريبية من ديمو فورمتك. مفيش أي مبالغ اتحصّلت فعليًا.', 'Demo invoice from the Formetak demo. No real payment was taken.'))}</div>
</body></html>`;
}
