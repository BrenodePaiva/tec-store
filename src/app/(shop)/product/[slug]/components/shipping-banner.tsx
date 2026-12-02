function TruckIcon() {
  return (
    <svg
      width="30"
      height="20"
      viewBox="0 0 30 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <path
        d="M3.4375 11.875L2.5 10H9.0625L8.3125 8.125H2.1875L1.25 6.25H11L10.25 4.375H1.075L0 2.5H4.6875C4.6875 1.83696 4.95089 1.20107 5.41973 0.732233C5.88857 0.263392 6.52446 0 7.1875 0H22.1875V5H25.9375L29.6875 10V16.25H27.1875C27.1875 17.2446 26.7924 18.1984 26.0891 18.9017C25.3859 19.6049 24.4321 20 23.4375 20C22.4429 20 21.4891 19.6049 20.7858 18.9017C20.0826 18.1984 19.6875 17.2446 19.6875 16.25H14.6875C14.6875 17.2446 14.2924 18.1984 13.5891 18.9017C12.8859 19.6049 11.9321 20 10.9375 20C9.94294 20 8.98911 19.6049 8.28585 18.9017C7.58259 18.1984 7.1875 17.2446 7.1875 16.25H4.6875V11.875H3.4375ZM23.4375 18.125C23.9348 18.125 24.4117 17.9275 24.7633 17.5758C25.115 17.2242 25.3125 16.7473 25.3125 16.25C25.3125 15.7527 25.115 15.2758 24.7633 14.9242C24.4117 14.5725 23.9348 14.375 23.4375 14.375C22.9402 14.375 22.4633 14.5725 22.1117 14.9242C21.76 15.2758 21.5625 15.7527 21.5625 16.25C21.5625 16.7473 21.76 17.2242 22.1117 17.5758C22.4633 17.9275 22.9402 18.125 23.4375 18.125ZM25.3125 6.875H22.1875V10H27.7625L25.3125 6.875ZM10.9375 18.125C11.4348 18.125 11.9117 17.9275 12.2633 17.5758C12.615 17.2242 12.8125 16.7473 12.8125 16.25C12.8125 15.7527 12.615 15.2758 12.2633 14.9242C11.9117 14.5725 11.4348 14.375 10.9375 14.375C10.4402 14.375 9.9633 14.5725 9.61167 14.9242C9.26004 15.2758 9.0625 15.7527 9.0625 16.25C9.0625 16.7473 9.26004 17.2242 9.61167 17.5758C9.9633 17.9275 10.4402 18.125 10.9375 18.125Z"
        fill="white"
      />
    </svg>
  );
}

const ShippingBanner = () => {
  return (
    <div className="border-border bg-secondary/40 flex items-center justify-between gap-4 rounded-[10px] border px-5.5 py-2">
      <div className="flex items-center gap-3">
        <TruckIcon />
        <div className="flex flex-col gap-0.5 leading-5">
          <span className="text-sm">
            Entrega via <span className="font-semibold">FSPacket®</span>
          </span>
          <span className="text-muted-foreground text-xs">
            <span className="text-primary">Envio</span> para todo Brasil
          </span>
        </div>
      </div>
      <span className="text-sm font-semibold whitespace-nowrap">Frete Grátis</span>
    </div>
  );
};

export default ShippingBanner;
