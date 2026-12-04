import { useQuery } from "@tanstack/react-query";
import { merchantDefaults } from "@percepto/shared";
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
    queryFn: () => api<typeof merchantDefaults>("/merchant"),
  });
}

export function BusinessContact() {
  const { data } = useMerchant();
  const { name, address, country, email, phone, registration } = {
    ...merchantDefaults,
    ...data,
  };

  return (
    <address className="business-contact">
      <strong>{name}</strong>
      <span>{address}</span>
      <span>{country}</span>
      <span>Company registration number {registration}</span>
      <a href={"mailto:" + email}>{email}</a>
      <a href={"tel:" + phone.replace(/[^+\d]/g, "")}>{phone}</a>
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
