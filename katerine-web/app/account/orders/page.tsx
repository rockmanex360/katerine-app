"use client";

import { useState } from "react";
import { useApi } from "@/lib/useApi";
import { getMyOrders } from "@/lib/api/orders";
import { getMyAddresses } from "@/lib/api/addresses";
import { useRequireAuth } from "@/lib/useRequireAuth";
import { Container } from "@/components/layout/Container";
import { PageLoading, PageError } from "@/components/ui/PageState";
import { OrderListCard } from "@/components/account/OrderListCard";
import { SavedAddresses } from "@/components/account/SavedAddresses";

export default function MyOrdersPage() {
  const user = useRequireAuth("orders");
  const [addressVersion, setAddressVersion] = useState(0);

  const { data: orders, loading: ordersLoading, error: ordersError } = useApi(
    () => (user ? getMyOrders() : Promise.resolve([])),
    [user?.id],
  );
  const { data: addresses, loading: addressesLoading } = useApi(
    () => (user ? getMyAddresses() : Promise.resolve([])),
    [user?.id, addressVersion],
  );

  if (!user) return <PageLoading />;

  return (
    <Container size="narrow" className="flex flex-col gap-8 pt-[52px] pb-20">
      <div className="flex flex-col gap-2">
        <h1 className="text-4xl font-extrabold text-ink">My orders</h1>
        <p className="text-[15px] text-ink-soft">
          Track deliveries, edit upcoming days, and download invoices.
        </p>
      </div>

      {ordersLoading ? (
        <PageLoading />
      ) : ordersError ? (
        <PageError message="Couldn't load your orders. Try refreshing." />
      ) : (
        <div className="flex flex-col gap-5">
          {(orders ?? []).length === 0 ? (
            <p className="rounded-xl bg-white px-6 py-12 text-center text-sm text-ink-muted shadow-card">
              No orders yet — start one from the menu.
            </p>
          ) : (
            (orders ?? []).map((order) => <OrderListCard key={order.id} order={order} />)
          )}
        </div>
      )}

      {!addressesLoading && (
        <SavedAddresses addresses={addresses ?? []} onChange={() => setAddressVersion((v) => v + 1)} />
      )}
    </Container>
  );
}
