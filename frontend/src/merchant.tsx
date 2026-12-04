import { useQuery } from "@tanstack/react-query";
import { supportEmail } from "@percepto/shared";
import { api } from "./client";

const fields = [
  ["name", "Merchant"],
  ["address", "Correspondence address"],
  ["country", "Merchant country"],
  ["registration", "Business registration"],
  ["email", "Support email"],
  ["phone", "Support phone"],
] as const;

export function useMerchant() {
  return useQuery({
    queryKey: ["merchant"],
    queryFn: () => api<Record<string, string>>("/merchant"),
  });
}

export function BusinessContact() {
  const { data } = useMerchant();
  const email = data?.email || supportEmail;

  return (
    <address className="business-contact">
      {data?.name && <strong>{data.name}</strong>}
      {data?.address && <span>{data.address}</span>}
      <a href={"mailto:" + email}>{email}</a>
      {data?.phone && <a href={"tel:" + data.phone}>{data.phone}</a>}
      {data?.registration && (
        <span>Business registration {data.registration}</span>
      )}
    </address>
  );
}

export function MerchantDetails() {
  const { data } = useMerchant();
  const provided = fields.filter(([key]) => data?.[key]);
  if (!provided.length) return null;

  return (
    <dl className="credit-rules merchant-details">
      {provided.map(([key, label]) => (
        <div key={key}>
          <dt>{label}</dt>
          <dd>
            {key === "email" ? (
              <a href={"mailto:" + data?.[key]}>{data?.[key]}</a>
            ) : (
              data?.[key]
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}
