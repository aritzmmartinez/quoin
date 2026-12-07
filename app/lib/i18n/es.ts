import type {
  DiscardReason,
  NoticeReason,
  RowErrorReason,
  RowTypeKey,
} from "~/adapters/ingestion/discard";
import type {
  ExposureKind,
  InstrumentType,
  LeafKind,
  Residence,
  Thesis,
} from "~/core/domain";
import type { RepurchaseAssetClass, Territory } from "~/core/tax";
import type { GlossaryEntry, GlossaryPlace, GlossaryTopic } from "../glossary";
import type { PendingKind } from "../instrument-filters";

export interface ExcludedNotice {
  symbol: string;
  day: string;
  count: number;
  amount: string;
  refresh: string;
  redownload: string;
  portfolio: string;
  instruments: string;
}

const SETTINGS = "Ajustes";
const EXTERNAL_DATA = "Datos externos";
const REFRESH_NOW = "Actualizar ahora";
const REDOWNLOAD = "Volver a descargar el histórico";
const REFRESH_RATES = `pulsa «${REFRESH_NOW}» en los tipos de cambio de ${EXTERNAL_DATA} (${SETTINGS})`;
const REFRESH_CPI = `pulsa «${REFRESH_NOW}» en el IPC de ${EXTERNAL_DATA} (${SETTINGS})`;

const ROW_TYPE_LABELS: Record<RowTypeKey, string> = {
  interest: "Intereses",
  deposit: "Ingreso",
  withdrawal: "Retirada",
  transferIn: "Transferencia recibida",
  transferOut: "Transferencia enviada",
  transfer: "Transferencia",
  directDebit: "Adeudo domiciliado",
  saveback: "Saveback",
  cardPayment: "Pago con tarjeta",
  cardPaymentAbroad: "Pago con tarjeta en el extranjero",
  reward: "Recompensa",
  earn: "Earn",
  earnWithdrawal: "Retirada de Earn",
  spend: "Entrega",
  receive: "Recepción",
  trade: "Operación",
};

const DISCARD_REASON_LABELS: Record<DiscardReason, string> = {
  "swap-unpriced": "Intercambios entre criptos sin precio",
  "crypto-transfer": "Transferencias de cripto",
  "reward-unpriced": "Recompensas sin precio",
  "fx-unavailable": "Operaciones sin tipo de cambio del día",
  "invalid-crypto-code": "Cripto con un código de activo no válido",
  "earn-return-unverified": "Vueltas de Earn sin verificar",
  "internal-move": "Movimientos entre tus monederos de Kraken",
  "card-spending": "Pagos con tarjeta",
  "saveback-unpaired": "Saveback sin compra emparejada",
  "unsupported-asset-class": "Clase de activo sin soporte",
  unsupported: "Sin soporte",
};

const DISCARD_REASON_HELP: Record<DiscardReason, string | null> = {
  "swap-unpriced": `No hay precio de esas fechas para uno de los activos de estos intercambios, así que no se han registrado y sus posiciones no los incluyen. En Instrumentos, abre el símbolo de ese activo y pulsa «${REDOWNLOAD}» con un rango que llegue a esas fechas. Después vuelve a importar este mismo fichero: lo ya registrado no se duplica.`,
  "crypto-transfer": null,
  "reward-unpriced": `No hay precio de esas fechas para el activo de estas recompensas, así que no se han registrado y su posición no las incluye. En Instrumentos, abre el símbolo de ese activo y pulsa «${REDOWNLOAD}» con un rango que llegue a esas fechas. Después vuelve a importar este mismo fichero: lo ya registrado no se duplica.`,
  "fx-unavailable": `El BCE no tenía tipo para el día de estas operaciones en otra divisa (una de hoy antes de las 16:00, o una divisa que no publica), o no se ha podido consultar, así que no se han importado y no cuentan en sus posiciones. Más tarde, ${REFRESH_RATES} y vuelve a importar este mismo fichero: lo ya registrado no se duplica.`,
  "invalid-crypto-code":
    "Quoin identifica cada cripto por su código de activo (BTC, ETH…), el mismo en todos los brókers, para que sus compras y ventas formen una sola posición. Estas filas traían otra cosa en ese lugar, así que no se han importado y su posición no las incluye.",
  "earn-return-unverified":
    "Dinero que vuelve de Earn a tu monedero de spot. Puede incluir el rendimiento además de lo que pusiste, y Quoin aún no ha comprobado cómo lo informa Kraken, así que no se ha registrado: tratarlo como un paso entre tus propios monederos perdería el rendimiento sin avisar. Tu posición de ese activo puede no cuadrar con la del bróker.",
  "internal-move":
    "Pasos entre tus propios monederos de Kraken, como asignar a Earn o retirar de ahí. No cambian lo que tienes, así que no se registran.",
  "card-spending": null,
  "saveback-unpaired":
    "No se ha encontrado la compra que pagó este saveback (una compra del mismo importe en los 7 días siguientes, y solo una). Si esa compra está en el fichero, cuenta como aportación tuya. Si está en otro export, importa uno que cubra las dos fechas.",
  "unsupported-asset-class":
    "Filas con una clase de activo (la columna asset_class del export) que Quoin todavía no lee, como bonos o derivados. No se han importado. Si son compras o ventas, la posición de ese activo no las incluye y puede no cuadrar con la del bróker.",
  unsupported: null,
};

const ROW_ERROR_LABELS: Record<RowErrorReason, string> = {
  "invalid-date": "Fecha no válida",
  "duplicate-id":
    "Mismo identificador de transacción que otra fila, con otro contenido",
  "invalid-number": "Número no válido",
  "missing-instrument": "Sin identificador del instrumento",
  "wrong-field-count": "Número de campos distinto del de la cabecera",
  unexpected: "Fallo inesperado de Quoin al leerla",
};

const NOTICE_LABELS: Record<NoticeReason, string> = {
  "account-transfer": "Transferencias con otra cuenta",
  "internal-booked-as-reward":
    "Movimientos internos registrados antes como recompensa",
};

const NOTICE_HELP: Record<NoticeReason, string> = {
  "account-transfer":
    "Efectivo que sale de esta cuenta de Kraken hacia otra cuenta, o que llega de ella. Se registra como retirada o como ingreso.",
  "internal-booked-as-reward":
    "Una versión anterior de Quoin registró estos pasos entre tus monederos de Kraken como recompensas, y siguen en el registro como compras en especie. No cambian lo que tienes, así que esa posición incluye unidades de más.",
};

const THESIS_LABELS: Record<Thesis, string> = {
  CORE: "Núcleo",
  CONVICTION: "Convicción",
  TACTICAL: "Táctica",
};
const THESIS_DESCRIPTIONS: Record<Thesis, string> = {
  CORE: "Núcleo indexado: lo que sostiene la cartera y no se toca.",
  CONVICTION:
    "Apuesta individual que quiero mantener años, no un índice ni un trade.",
  TACTICAL: "Posición tomada con la salida en mente.",
};
const TYPE_LABELS: Record<InstrumentType, string> = {
  ETF: "ETF",
  STOCK: "Acción",
  CRYPTO: "Cripto",
  BOND: "Bono",
  COMMODITY: "Materia prima",
  CASH: "Efectivo",
};

const RESOLVES_LABELS: Record<LeafKind, (id: string) => string> = {
  COMPANY: () => "Empresa",
  COMMODITY: (id) => `Materia prima · ${id}`,
  CRYPTO: (id) => `Cripto · ${id}`,
  UNRESOLVED: () => "Sin desglosar",
};

const EXPOSURE_KIND_LABELS: Record<ExposureKind, string> = {
  COMPANY: "Acción",
  EQUITY_FUND: "Fondo de renta variable",
  BOND_FUND: "Fondo de bonos",
  COMMODITY: "Materias primas",
  CRYPTO: "Cripto",
};

export const es = {
  common: {
    close: "Cerrar",
    cancel: "Cancelar",
    save: "Guardar",
    marketDataUnavailable:
      "No se ha podido consultar la fuente de precios. Inténtalo de nuevo.",
    halted: (cause: string): string =>
      `Se ha detenido sin terminar: ${cause.replace(/\.+$/, "")}. No es un fallo de un instrumento concreto, así que no se ha seguido con los demás.`,
    noRateExcluded: (names: readonly string[]): string => {
      const one = names.length === 1;
      return `Sin tipo de cambio: ${names.join(", ")}. ${one ? "Tiene" : "Tienen"} operaciones en otra divisa que no se han podido convertir a euros, así que ${one ? "queda" : "quedan"} fuera de todas las cifras: un tipo inventado daría un coste y un valor falsos. Las operaciones siguen en Movimientos.`;
    },
    noRateTax: (names: string): string =>
      `Sin tipo de cambio: ${names}. Sus operaciones no se han podido convertir a euros y no entran en este cálculo. Revísalo antes de usar estas cifras en la declaración.`,
    unclassifiedTax: (names: string, citation: string): string =>
      `Sin regla de recompra: ${names}. Su tipo (bono, materia prima o efectivo) no es un valor cotizado ni un criptoactivo: un bono directo da rendimiento del capital mobiliario, al que la regla de recompra (${citation}) no se aplica, y una materia prima directa tendría su propia regla, que Quoin no modela. Sus ventas se calculan sin regla de recompra. Revísalas antes de usar estas cifras en la declaración.`,
  },
  notFound: {
    title: "Página no encontrada",
    body: "Esa dirección no corresponde a ninguna pantalla de Quoin.",
    home: "Ir al resumen",
  },
  deviceUnclaimed: {
    title: "Quoin no puede arrancar",
    body: "No se ha podido comprobar la identidad de sincronización de esta base de datos, así que no se ha escrito nada. El motivo está en el registro del servidor: corrígelo y recarga.",
  },
  unsupportedResidence: {
    title: "Actualiza Quoin",
    body: "Otro dispositivo ha guardado una residencia fiscal que esta versión de Quoin no conoce. Tus datos están intactos: actualiza Quoin en este equipo para seguir.",
  },
  select: {
    empty: "Sin resultados",
  },
  datePicker: {
    placeholder: "Elegir fecha",
    open: "Abrir calendario",
    prevMonth: "Mes anterior",
    nextMonth: "Mes siguiente",
    today: "Hoy",
    clear: "Quitar",
    weekdays: ["L", "M", "X", "J", "V", "S", "D"],
    weekdayNames: [
      "lunes",
      "martes",
      "miércoles",
      "jueves",
      "viernes",
      "sábado",
      "domingo",
    ],
  },
  steps: {
    label: "Pasos",
    done: " (hecho)",
    current: " (paso actual)",
    goTo: (label: string): string => `Volver a «${label}»`,
  },
  nav: {
    brand: "Quoin",
    home: "Quoin, ir al resumen",
    overview: "Resumen",
    portfolio: "Cartera",
    allocation: "Asignación",
    movements: "Movimientos",
    instruments: "Instrumentos",
    version: (v: string): string => `v${v}`,
    groups: {
      portfolio: "Cartera",
      analysis: "Análisis",
      system: "Sistema",
    },
    collapse: "Contraer el menú",
    expand: "Desplegar el menú",
  },
  theme: {
    label: "Tema",
    dark: "Oscuro",
    light: "Claro",
    system: "Sistema",
  },
  settings: {
    title: SETTINGS,
    subtitle: (version: string): string => `Quoin v${version} · AGPL-3.0`,
    soon: "Próximamente",
    appearance: {
      title: "Apariencia",
      desc: "Cómo se muestra Quoin en este dispositivo.",
      theme: { label: "Tema", hint: "Oscuro es el tema principal de Quoin" },
    },
    preferences: {
      title: "Preferencias",
      desc: "Formato de las cifras y el idioma de la interfaz.",
      currency: {
        label: "Moneda de visualización",
        hint: "Convierte todos los importes a esta divisa",
      },
      language: { label: "Idioma" },
    },
    tax: {
      title: "Fiscalidad",
      desc: "Qué reglas del IRPF aplica la vista Fiscal de Realizado.",
      residence: {
        label: "Residencia fiscal",
        options: {
          bizkaia: "Régimen foral, NF 13/2013",
          gipuzkoa: "Régimen foral, NF 3/2014",
          alava: "Régimen foral, NF 33/2013",
          navarra: "Régimen foral, DFLeg 4/2008",
          comun: "Península, Baleares, Ceuta y Melilla",
          canarias: "Islas Canarias, hora canaria",
        } satisfies Record<Residence, string>,
        help: "Cambia la escala del ahorro, la regla de recompra, la compensación entre bolsas y la exención de dividendos, y también el día y el año en que cae cada operación y la hora que se muestra. Lo ya guardado no se recalcula: los días de entrada en vigor de los planes, el día de cada precio y los tipos de cambio ya aplicados se quedan como estaban.",
        ceutaMelilla:
          "La deducción por rentas obtenidas en Ceuta y Melilla no se calcula.",
      },
    },
    portfolio: {
      title: "Cartera",
      desc: "Parámetros que usan los análisis de Asignación y Coste de oportunidad.",
      threshold: {
        label: "Umbral de concentración",
        hint: "Una posición por encima se marca como concentrada",
        decrease: "Bajar el umbral",
        increase: "Subir el umbral",
        above: (threshold: string): string => `Con ${threshold} se marcan`,
        loading: "Calculando la exposición real…",
        noneAbove: (threshold: string): string =>
          `Con ${threshold} no se marca ninguna posición.`,
      },
      benchmark: {
        label: "Índice de referencia",
        hint: "Usado en Coste de oportunidad y en el Resumen. Solo puedes comparar con instrumentos que tienes o has tenido en cartera, con símbolo mapeado e histórico en euros o en una divisa con tipos del BCE",
        search: "Buscar ticker o nombre",
        since: (date: string): string => `histórico desde ${date}`,
        unusable:
          "No disponible: ningún instrumento con histórico valorable lleva este símbolo",
        none: "Ningún instrumento tiene todavía símbolo e histórico valorable. Asígnale uno en la columna Símbolo de Instrumentos: al guardarlo se descarga su histórico.",
      },
    },
    externalData: {
      title: EXTERNAL_DATA,
      desc: "Lo que Quoin descarga de fuera. Cada fuente se actualiza por separado.",
      refresh: REFRESH_NOW,
      refreshing: "Actualizando…",
      lastChecked: (when: string): string => `Última actualización: ${when}`,
      neverChecked: "Nunca actualizado",
      dataUntil: (date: string): string => `Datos hasta ${date}`,
      dataUntilFor: (date: string, name: string): string =>
        `Datos hasta ${date}, por ${name}`,
      noData: "Sin datos todavía",
      prices: {
        label: "Precios",
        hint: "Yahoo Finance: acciones y fondos abiertos e índice de referencia",
      },
      cryptoPrices: {
        label: "Precios de cripto",
        hint: "Market Data: Kraken. Cripto abiertas con un par de Kraken",
      },
      inflation: { label: "IPC", hint: "INE: nacional y Bizkaia" },
      rates: {
        label: "Tipos de cambio",
        hint: "Banco Central Europeo: divisas en uso",
      },
    },
    devices: {
      title: "Dispositivos",
      desc: "Los móviles vinculados sincronizan con este equipo por la red local.",
      refused: "Esta acción solo se puede hacer desde Quoin.",
      saved: {
        name: "Nombre guardado",
        host: "Dirección guardada",
        port: "Puerto guardado",
        revoked: (name: string): string => `«${name}» revocado`,
      },
      name: {
        label: "Nombre de este equipo",
        hint: "El que verá el móvil al vincularse",
        invalid: "El nombre no puede pasar de 100 caracteres.",
      },
      address: {
        host: {
          label: "Dirección de este equipo",
          hint: "La IP de la red local con la que el móvil llegará hasta aquí",
          hintManual:
            "Quoin no puede ver la IP de este equipo desde aquí. Escríbela una vez y se recordará",
          placeholder: "192.168.1.20",
        },
        port: {
          label: "Puerto de sincronización",
          hint: "El que se publica hacia la red local",
          database: (path: string, kind: "ledger" | "scratch" | "other") =>
            `Base de datos: ${path} (${{ ledger: "ledger real", scratch: "base de pruebas", other: "ni el ledger ni la de pruebas" }[kind]})`,
        },
        save: "Guardar",
        invalidHost: "Escribe una dirección IP o un nombre de equipo válidos.",
        invalidPort: "El puerto debe ser un número entre 1 y 65535.",
      },
      pair: {
        start: "Vincular un móvil",
        scan: "El móvil sincroniza con este equipo por la red local, cifrado y sin pasar por internet.",
        steps: [
          {
            title: "Abre Quoin en el móvil",
            body: "Ajustes → Sincronización → Vincular con tu PC.",
          },
          {
            title: "Escanea este código",
            body: "El móvil y este equipo tienen que estar en la misma red.",
          },
          {
            title: "Compara el código",
            body: "Si es el mismo en los dos, vincula. Si no, rechaza.",
          },
        ],
        expiresIn: (time: string): string => `Caduca en ${time}`,
        qrLabel: "Código QR para vincular un móvil",
        confirmTitle: (name: string): string => `¿Vincular «${name}»?`,
        confirmBody:
          "Comprueba que el código es el mismo en los dos dispositivos.",
        code: "Código",
        confirm: "Vincular",
        reject: "Rechazar",
        cancel: "Cancelar",
        again: "Generar otro código",
        expired: "El código ha caducado.",
        rejected: "Vinculación rechazada.",
        done: (name: string): string => `«${name}» ya está vinculado.`,
        needAddress: "Indica antes la dirección de este equipo.",
        portUnavailable: (port: number): string =>
          `No se ha podido abrir el puerto ${port}. Comprueba que no lo esté usando otro programa.`,
      },
      list: {
        empty: "Ningún móvil vinculado.",
        pairedAt: (when: string): string => `Vinculado ${when}`,
        lastSync: (when: string, address: string): string =>
          `Sincronizó ${when}, desde ${address}`,
        neverSynced: "Aún no ha sincronizado",
        revoke: "Revocar",
        confirmRevoke: (name: string): string =>
          `«${name}» dejará de poder sincronizar. Para volver a usarlo habrá que vincularlo de nuevo.`,
      },
      counts: {
        none: "Sin cambios",
        ledger: (n: number): string =>
          n === 1 ? "1 movimiento" : `${n} movimientos`,
        instruments: (n: number): string =>
          n === 1 ? "1 instrumento" : `${n} instrumentos`,
        targets: (n: number): string => (n === 1 ? "1 plan" : `${n} planes`),
        holdings: (n: number): string =>
          n === 1 ? "1 composición" : `${n} composiciones`,
        identities: (n: number): string =>
          n === 1 ? "1 identidad" : `${n} identidades`,
        settings: "la residencia",
        replaced: (n: number): string =>
          n === 1 ? "1 operación reemplazada" : `${n} operaciones reemplazadas`,
        setAside: (n: number): string =>
          n === 1 ? "1 movimiento apartado" : `${n} movimientos apartados`,
      },
      failedPrices: (n: number): string =>
        n === 1
          ? "Una descarga ha fallado tras la última sincronización. Se volverá a intentar en la próxima actualización de precios."
          : `${n} descargas han fallado tras la última sincronización. Se volverán a intentar en la próxima actualización de precios.`,
      failedRates: (n: number): string =>
        `${n === 1 ? "Una descarga de tipos de cambio ha fallado" : `${n} descargas de tipos de cambio han fallado`} tras la última sincronización. Para reintentarlo, ${REFRESH_RATES}.`,
    },
  },
  fx: {
    rateConflict: {
      title: (currencies: readonly string[]): string => {
        const list = currencies.join(", ");
        return currencies.length === 1
          ? `El BCE publica ahora otro tipo para días ya guardados de ${list}, así que la serie de tipos de ${list} no se ha actualizado. Actualizar los tipos no lo resuelve mientras no coincidan.`
          : `El BCE publica ahora otro tipo para días ya guardados de ${list}, así que las series de tipos de ${list} no se han actualizado. Actualizar los tipos no lo resuelve mientras no coincidan.`;
      },
      line: (
        currency: string,
        day: string,
        stored: string,
        incoming: string,
      ): string =>
        `${currency}, ${day}: guardado ${stored}, el BCE da ${incoming}`,
    },
    unrated: (
      names: readonly string[],
      currencies: readonly string[],
    ): string => {
      const one = names.length === 1;
      return `Sin tipo de cambio reciente: ${names.join(", ")}. ${one ? "Cotiza" : "Cotizan"} en ${currencies.join(", ")} y no hay un tipo del BCE de la última semana, así que ${one ? "queda" : "quedan"} sin valorar, igual que un instrumento sin precio. Para ${one ? "valorarlo" : "valorarlos"}, ${REFRESH_RATES}.`;
    },
    noClosesInBase: `Su histórico de precios está en otra divisa y no hay tipo de cambio de ninguna de esas fechas, así que no se puede dibujar en euros. Para verlo, ${REFRESH_RATES}.`,
    ratesUnavailableFor: (names: string): string =>
      `El BCE no ha respondido, así que no se ha descargado el histórico de ${names}: cotiza en una divisa de la que no hay tipos guardados. Pruébalo más tarde con «${REDOWNLOAD}» en Instrumentos.`,
    unratedCloses: (count: number): string =>
      count === 1
        ? "1 cierre no se muestra: no hay tipo de cambio de esa semana."
        : `${count} cierres no se muestran: no hay tipo de cambio de esas semanas.`,
    quotedIn: (currency: string): string =>
      `Cotiza en ${currency}: se valora en euros con el tipo del BCE.`,
    noRateSeries: (currency: string): string =>
      `El BCE no publica tipos para ${currency}, así que este símbolo no se puede valorar. Elige su cotización en otra plaza.`,
    noRateSeriesHistory: (symbol: string, currency: string): string =>
      `El histórico de ${symbol} viene en ${currency} y el BCE no publica tipos para esa divisa, así que no se ha tocado nada.`,
    noRateSeriesCount: (count: number): string =>
      count === 1
        ? "1 símbolo cotiza en una divisa para la que el BCE no publica tipos y no se ha descargado su histórico. Cámbialo en la columna Símbolo de Instrumentos."
        : `${count} símbolos cotizan en divisas para las que el BCE no publica tipos y no se ha descargado su histórico. Cámbialos en la columna Símbolo de Instrumentos.`,
    sync: {
      loading: "Actualizando tipos del BCE…",
      upToDate: "Los tipos de cambio ya estaban al día.",
      added: (n: number): string =>
        n === 1 ? "1 tipo de cambio añadido" : `${n} tipos de cambio añadidos`,
      none: "No hay ninguna divisa distinta del euro en uso.",
      error: "No se pudieron actualizar los tipos de cambio.",
      unavailable: "El BCE no responde. Prueba más tarde.",
      conflict: (currencies: readonly string[]): string =>
        `El BCE ha corregido tipos ya guardados de ${currencies.join(", ")}: no se ha escrito nada de ${currencies.length === 1 ? "esa divisa" : "esas divisas"}.`,
    },
  },
  glossary: {
    open: "Glosario de términos",
    title: "Glosario",
    search: "Buscar un término",
    noResults: "Ningún término coincide con la búsqueda.",
    topics: {
      all: "Todos",
      returns: "Rentabilidad",
      costs: "Costes",
      portfolio: "Cartera",
      tax: "Fiscalidad",
    } satisfies Record<GlossaryTopic | "all", string>,
    where: "Dónde lo ves",
    places: {
      summary: "Resumen",
      portfolio: "Cartera",
      realized: "Realizado",
      tax: "Realizado · Fiscal",
      allocation: "Asignación",
      rebalance: "Asignación · Rebalanceo",
      currency: "Asignación · Divisa",
      overlap: "Asignación · Solapamiento",
      target: "Objetivo",
      instruments: "Instrumentos",
      instrument: "Ficha de cada instrumento",
      opportunityCost: "Coste de oportunidad",
      ter: "Coste del TER",
      settings: "Ajustes",
    } satisfies Record<GlossaryPlace, string>,
    terms: [
      {
        term: "Resultado latente y realizado",
        topic: "returns",
        where: ["portfolio", "realized"],
        short: "El resultado de tus inversiones, en euros.",
        detail:
          "El resultado latente es lo que ganarías si vendieras hoy lo que sigues teniendo: valor actual menos lo que te costó. El realizado es el de lo que ya vendiste, cerrado. Se muestran por separado porque responden preguntas distintas: «cómo va lo que tengo» y «cuánto he ganado ya de verdad». Ese coste incluye las comisiones, porque el coste de adquisición las incluye a efectos fiscales y excluirlas maquillaría la rentabilidad.",
      },
      {
        term: "TER",
        topic: "costs",
        where: ["ter", "instruments", "instrument"],
        short:
          "Lo que te cuesta al año la gestión de tus fondos, en porcentaje.",
        detail:
          "Un TER del 0,20 % sobre 10.000 € son 20 € al año, descontados directamente del valor del fondo. Nunca aparece como un cargo en tu extracto, porque el precio que cotiza el fondo ya sale neto de ese coste. Es la razón principal por la que dos fondos que replican el mismo índice pueden dar rentabilidades ligeramente distintas. Lo anotas tú en Instrumentos, porque no viene en ningún extracto. Un instrumento sin TER queda fuera del ponderado y cuenta como 0 % en el coste acumulado, que por eso es un suelo y no una estimación.",
      },
      {
        term: "TWR",
        topic: "returns",
        where: ["summary", "instrument"],
        short: "Mide cómo lo han hecho los activos, sin comisiones.",
        detail:
          "Es una marca de precio pura: cómo se habría comportado tu cartera si hubieras invertido todo de golpe al principio, sin importar cuándo metiste cada euro ni cuánto te costó cada operación. Por eso diverge del MWR, que sí tiene en cuenta ambas cosas. Quoin la calcula desde la primera operación incluida hasta hoy, sin depender del rango del gráfico: con un año o más se muestra anual, con lo que supone en todo el periodo al lado. Con menos, se muestra el rendimiento del periodo, porque anualizar unos meses extrapolaría una racha a un año entero. Las posiciones abiertas sin precio quedan fuera con todas sus operaciones, pero las ya cerradas sí cuentan.",
      },
      {
        term: "MWR / TIR",
        topic: "returns",
        where: ["summary", "instrument", "opportunityCost"],
        short: "Mide cómo lo ha hecho tu dinero, no el activo.",
        detail:
          "Pondera cada aportación por cuánto tiempo lleva invertida. Si metiste 1.000 € hace 3 años y otros 1.000 € el mes pasado, una subida de hace 2 años pesa mucho en el TWR, porque el activo llevaba tiempo subiendo, pero casi nada en tu MWR, porque la mayoría de tu dinero acaba de llegar. Aportando poco a poco divergen a propósito. No es un error, son preguntas distintas. Se calcula sobre el mismo periodo y las mismas operaciones que el TWR, y siempre en euros nominales, aunque el resto de la pantalla esté en poder adquisitivo de hoy: sus flujos son los euros que salieron del banco.",
      },
      {
        term: "AVCO",
        topic: "portfolio",
        where: ["portfolio", "instrument"],
        short:
          "Coste medio ponderado: tu precio medio de compra, recalculado cada vez que compras más.",
        detail:
          "Si compras 10 acciones a 100 € y luego 10 más a 120 €, tu AVCO es 110 €. Al vender, Quoin usa ese coste medio para calcular la ganancia, y es el criterio de tu vista de cartera y de Realizado. No es el que exige la declaración.",
      },
      {
        term: "FIFO",
        topic: "tax",
        where: ["tax"],
        short:
          "«Primero en entrar, primero en salir», el criterio fiscal obligatorio.",
        detail:
          "A diferencia del AVCO, FIFO empareja cada venta con las compras más antiguas, no con un precio medio. Con el mismo ejemplo, 10 a 100 € y 10 a 120 €, si vendes 10, FIFO dice que vendiste las primeras, a 100 €, mientras que AVCO habría usado 110 €. Por eso el resultado de una venta puede diferir entre tu vista normal y la pestaña Fiscal. Son dos criterios legítimos para preguntas distintas.",
      },
      {
        term: "Exposición real",
        topic: "portfolio",
        where: ["allocation"],
        short: "Ver qué hay de verdad dentro de tus fondos, no solo su nombre.",
        detail:
          "«Tener un fondo indexado global» no dice mucho por sí solo. Lo que importa es qué empresas contiene y con qué peso. Mirando por transparencia, Quoin desglosa cada fondo en sus componentes reales y los suma a tus posiciones directas, para que veas tu exposición real a cada empresa y no solo al envoltorio.",
      },
      {
        term: "Solapamiento",
        topic: "portfolio",
        where: ["overlap"],
        short: "Cuánto se repiten las mismas empresas entre dos de tus fondos.",
        detail:
          "Dos fondos con nombres distintos pueden compartir gran parte de sus componentes. Un fondo mundial y uno de emergentes, por ejemplo, comparten TSMC o Samsung. Si el solapamiento es alto, tener dos fondos te da menos diversificación real de la que parece.",
      },
      {
        term: "Umbral de concentración",
        topic: "portfolio",
        where: ["allocation", "settings"],
        short:
          "El porcentaje a partir del cual una posición se considera demasiado grande.",
        detail:
          "No hay un número universal, pero entre el 10 % y el 15 % es una referencia habitual de alarma para una sola posición. Quoin marca en rojo lo que supere el umbral que definas, para que decidas tú si es un riesgo asumido a propósito o algo a corregir.",
      },
      {
        term: "Rebalanceo y desvío",
        topic: "portfolio",
        where: ["rebalance", "target"],
        short:
          "Cuánto se ha desviado tu cartera del reparto que te propusiste.",
        detail:
          "Si tu plan era un 70 % en renta variable y un 30 % en oro, y las subidas lo han dejado en 80 y 20, esa diferencia es el desvío. Rebalancear lo corrige, y Quoin lo hace sin vender: reparte tu próxima aportación hacia lo que se ha quedado corto, para no generar impuestos innecesarios.",
      },
      {
        term: "Coste de oportunidad",
        topic: "costs",
        where: ["opportunityCost", "summary"],
        short:
          "Qué habría pasado si, en vez de tus activos, hubieras comprado siempre el índice.",
        detail:
          "Quoin recrea tus mismas fechas e importes como si cada aportación hubiera ido a un índice de referencia. La diferencia te dice si elegir activos concretos ha compensado frente a simplemente indexar.",
      },
      {
        term: "Divisa cubierta",
        topic: "portfolio",
        where: ["currency", "instruments"],
        short: "Un fondo que neutraliza el efecto del tipo de cambio.",
        detail:
          "Un fondo de oro en dólares sin cobertura depende tanto del oro como del cambio entre el dólar y el euro. Uno con la divisa cubierta anula ese segundo efecto con derivados, así que tu resultado sigue de cerca al activo subyacente, a cambio de un coste extra normalmente ya incluido en su TER.",
      },
      {
        term: "Nominal frente a real",
        topic: "returns",
        where: ["summary", "realized"],
        short: "Nominal son tus euros tal cual. Real, ajustados por inflación.",
        detail:
          "1.000 € ganados hoy no valen lo mismo que hace 3 años, porque los precios han subido de por medio. El modo Real descuenta el IPC de cada aportación según su mes, para que la rentabilidad refleje poder adquisitivo real y no solo la cifra en pantalla.",
      },
      {
        term: "Base del ahorro",
        short:
          "La parte del IRPF donde tributa lo que ganas al vender y lo que te rinde el ahorro.",
        detail:
          "Las ganancias y pérdidas al vender y los rendimientos del capital mobiliario (intereses, dividendos y el saveback) tributan en la base del ahorro, con su propia escala y aparte de tu sueldo. Cada tipo de renta va en su bolsa, y lo que una bolsa pierde puede compensar a la otra solo dentro de los límites de tu territorio; lo que no se compensa se arrastra a los años siguientes. La escala, los límites y los plazos dependen de tu residencia: la vista fiscal de Realizado los aplica y cita la norma de cada uno.",
        topic: "tax",
        where: ["tax", "summary"],
      },
      {
        term: "Regla de recompra",
        short:
          "Si vuelves a comprar lo que vendiste con pérdida poco antes o poco después, esa pérdida se aplaza.",
        detail:
          "Vender con pérdida y comprar el mismo valor, u otro homogéneo, dentro de un plazo alrededor de la venta impide compensar esa pérdida todavía. No se pierde: se aplaza en proporción a lo recomprado y queda sobre las participaciones que hicieron de recompra, hasta que se venden sin una nueva recompra. El plazo y a qué activos alcanza dependen de tu territorio y del tipo de activo; la vista fiscal de Realizado aplica la regla venta a venta y muestra lo que queda pendiente.",
        topic: "tax",
        where: ["tax"],
      },
      {
        term: "Coeficiente de actualización",
        short:
          "En Bizkaia, Gipuzkoa y Álava, el coste de lo que vendes se actualiza según el año en que lo compraste.",
        detail:
          "Cada Diputación aprueba cada año una tabla que multiplica el coste de adquisición (precio más gastos de compra) por un coeficiente según el año de compra. Lo comprado hace años cuesta, a efectos fiscales, algo más de lo que pagaste, y la ganancia baja; si la venta es con pérdida, la pérdida sube. La vista fiscal de Realizado enseña en cada venta el coste sin actualizar, el actualizado y el coeficiente de cada lote. Si Quoin no tiene la tabla del año de la venta, el coste va sin actualizar y lo avisa. Navarra y el régimen común no tienen coeficientes. No tiene que ver con el interruptor nominal y real.",
        topic: "tax",
        where: ["tax"],
      },
    ] satisfies GlossaryEntry[],
  },
  periodReturn: {
    annual: (cumulative: string, since: string): string =>
      `anual · ${cumulative} acumulado desde el ${since}`,
    annualEquivalent: (period: string, since: string): string =>
      `anual · equivale a ${period} en el periodo desde el ${since}`,
    period: (since: string): string => `del periodo · desde el ${since}`,
    unavailable: "sin solución",
  },
  range: {
    label: "Rango temporal",
    m1: "1M",
    m6: "6M",
    y1: "1A",
    all: "Todo",
    empty: "Sin datos en este rango.",
  },
  chart: {
    loading: "Cargando gráfico",
    max: (value: string): string => `máx ${value}`,
    min: (value: string): string => `mín ${value}`,
  },
  basis: {
    label: "Base de cálculo",
    about: "Sobre la base real",
    nominal: "Nominal",
    real: "Real",
    nominalHint: "Euros corrientes, sin ajustar por inflación",
    realHint: "Euros ajustados por el IPC",
    reference: (period: string): string => `en euros de ${period}`,
    synced: (relative: string): string => `IPC actualizado ${relative}`,
    neverSynced: "IPC sin fecha de actualización",
    perFlow:
      "Cada aportación se ajusta con el IPC de su propio mes, no el total de golpe.",
    lag: "El valor de mercado es el de hoy: el IPC del mes en curso aún no está publicado, así que la referencia va unas semanas por detrás.",
    maybeBehind:
      "El último IPC guardado tiene ya varias semanas. Puede que el INE haya publicado algún mes que aún no tienes, y la app no lo sabe sin volver a preguntar.",
    noIndex:
      "No hay ningún dato de IPC guardado, así que no se puede ajustar por inflación.",
    gaps: (periods: string): string =>
      `Faltan datos de IPC para ${periods}. No se ajusta nada: rellenar un hueco por interpolación inventaría un nivel de precios que nadie ha medido.`,
    showingNominal: "Se muestran importes nominales.",
    sync: {
      action: "Sincronizar IPC",
      loading: "Sincronizando IPC…",
      upToDate: "El IPC ya estaba al día.",
      added: (n: number): string =>
        n === 1 ? "1 mes de IPC añadido" : `${n} meses de IPC añadidos`,
      error: "No se pudo sincronizar el IPC.",
      unavailable: "El INE no responde. Prueba más tarde.",
      rebase: (series: string): string =>
        `${series}: el INE ha vuelto a publicar el IPC con un nuevo año base. Quoin no mezcla niveles de dos bases y aún no puede reemplazar la serie desde la app, así que esta serie no se actualiza: el modo Real sigue con los meses que ya tenía.`,
    },
  },
  pagination: {
    size: "Filas por página",
    label: "Paginación",
    previous: "Página anterior",
    next: "Página siguiente",
    status: (page: number, count: number): string => `${page} / ${count}`,
    range: (from: number, to: number, total: number): string =>
      `${from}–${to} de ${total}`,
  },
  summary: {
    title: "Resumen",
    status: {
      phoneSynced: (when: string): string =>
        `Sincronizado con el móvil ${when}`,
      pricesCurrent: "Precios al día",
      pricesOf: (day: string): string => `Precios del ${day}`,
    },
    moreViews: "Más vistas del resumen",
    hero: {
      label: "Valor total de la cartera",
      rangeLabel: (range: string): string => `en ${range}`,
      allTimeLabel: "desde el inicio",
      unpriced: (count: number, cost: string): string =>
        `${count} sin valorar (${cost} de coste)`,
      empty: "Aún no hay posiciones valoradas.",
    },
    chart: {
      title: "Evolución de la cartera",
      value: "Valor",
      invested: "Coste",
      building: "Se necesitan al menos dos puntos para dibujar la evolución.",
      unpriced: (count: number): string =>
        count === 1
          ? "El gráfico no incluye 1 posición sin valorar"
          : `El gráfico no incluye ${count} posiciones sin valorar`,
    },
    stats: {
      cost: {
        label: "Coste",
        sub: "Coste de lo que tienes: todas las posiciones abiertas, valoradas o no, con comisiones.",
      },
    },
    returns: {
      twr: "TWR",
      mwr: "MWR / TIR",
      twrAnnual: "TWR anual",
      mwrAnnual: "MWR / TIR anual",
      coverage: (priced: number, open: number): string =>
        `Sobre ${priced} de ${open} posiciones abiertas`,
      nominal: "En euros nominales.",
    },
    realizedPill: "Realizado y fiscal",
    realizedCard: {
      title: (year: number): string => `Realizado ${year}`,
      base: "Base del ahorro",
      gains: "Ganancias y pérdidas",
      income: "Rendimientos del ahorro",
      split: "Reparto de la base entre ganancias y rendimientos",
      quota: "Cuota estimada",
      noScale: (year: number): string => `Sin escala para ${year}`,
      empty: (year: number): string =>
        `Sin ventas ni rendimientos del ahorro en ${year}.`,
      detail: "Ver detalle fiscal",
    },
    allocation: {
      title: "Asignación",
      link: "Ver asignación",
      empty: "Sin datos de asignación.",
    },
    top: {
      title: "Mayores posiciones",
      link: "Ver cartera",
      count: (n: number): string =>
        n === 1 ? "1 posición" : `${n} posiciones`,
      empty: "Sin posiciones valoradas.",
    },
  },
  allocation: {
    byType: {
      title: "Por tipo",
      hint: "Lo que pesa cada clase de instrumento por su valor de mercado, sin mirar dentro de los fondos. Lo que no tiene precio no entra.",
    },
    views: {
      label: "Vista",
      exposure: "Exposición",
      rebalance: "Rebalanceo",
      currency: "Divisa",
      overlap: "Solapamiento",
    },
    intro:
      "Tu posición directa más lo que llevas dentro de tus ETFs, mirando por transparencia lo que hay en cada fondo.",
    title: "Exposición real por valor",
    legend: {
      direct: "Posición directa",
      via: "Vía ETFs",
      threshold: (pct: string): string => `Umbral ${pct}`,
    },
    thresholdEdit: "Cambiar el umbral en Ajustes",
    stats: {
      total: "Total resuelto",
      leaves: "Hojas resueltas",
      unresolved: "Sin desglosar",
      tail: (count: number): string => `Cola (${count} hojas < 0,5 %)`,
      negativeUnresolved:
        "El «sin desglosar» sale negativo porque alguno de tus fondos lleva caja negativa: sus posiciones suman más del 100 %.",
    },
    kinds: {
      COMPANY: "empresa",
      COMMODITY: "materia prima",
      CRYPTO: "cripto",
      UNRESOLVED: "sin desglosar",
    },
    splitBoth: (direct: string, via: string): string =>
      `${direct} directa \u00b7 ${via} vía ETFs`,
    splitDirect: "posición directa",
    splitVia: "vía ETFs",
    direct: "posición directa",
    insideFund: (weight: string): string => `${weight} del fondo`,
    empty:
      "Sin exposición que mostrar. Importa operaciones y sincroniza precios.",
    coverage: {
      title: "Cobertura del desglose",
      resolved: "resuelto",
      unresolved: "sin desglosar",
      share: (pct: string): string => `${pct} de la cartera desglosado`,
    },
    reading: {
      title: "Lectura",
      lead: "Tu mayor concentración es ",
      isA: ": un ",
      breakdown: (direct: string, via: string): string =>
        ` de la cartera: ${direct} en posición directa y ${via} a través de tus ETFs.`,
      allDirect: " de la cartera, toda en posición directa.",
      allVia: " de la cartera, toda a través de tus ETFs.",
      over: (threshold: string): string => `Supera tu umbral del ${threshold}.`,
      viaNote:
        "La parte que va dentro de un fondo indexado no se puede recortar sin salirte del índice.",
      top3: "Tres mayores exposiciones",
      analysed: "Valores analizados",
      threshold: "Umbral configurado",
      empty: "Todavía no hay exposición resuelta que leer.",
    },
  },
  currency: {
    title: "Exposición por divisa",
    intro:
      "Comprar NVIDIA en Xetra pagando euros no te da exposición al euro: eso es el precio de Nueva York en dólares, convertido al instante. Lo que cuenta es la divisa del mercado principal de cada valor, tanto el que tienes directo como el que viaja dentro de tus fondos.",
    stats: {
      base: "En euros",
      foreign: "Fuera del euro",
      unresolved: "Sin determinar",
    },
    unresolvedLabel: "Sin determinar",
    unresolvedTitle: "Por qué queda valor sin determinar",
    unresolvedBody:
      "No se reparte entre las divisas conocidas: hacerlo inventaría una exposición que no tienes. Aquí caen las hojas sin identidad canónica resuelta, las clases de acción listadas en más de un país (no hay una sola divisa que sea la respuesta) y la parte de tus fondos que el emisor no desglosa.",
    unresolvedFix:
      "Algunas identidades se resolvieron antes de que Quoin guardara su mercado principal y siguen sin él. Volver a resolverlas aún no se puede hacer desde la app, así que su valor queda aquí, sin determinar.",
    hedged: (count: number): string =>
      count === 1
        ? "1 instrumento cubierto a euro cuenta como euro, no como la divisa de su subyacente."
        : `${count} instrumentos cubiertos a euro cuentan como euro, no como la divisa de su subyacente.`,
    empty:
      "Sin exposición por divisa que mostrar. Importa operaciones y sincroniza precios.",
  },
  overlap: {
    title: "Solapamiento entre fondos",
    intro:
      "Cuánto de dos fondos es la misma empresa: por cada valor que ambos tienen, el menor de sus dos pesos, sumado. Dos fondos con nombres muy distintos pueden estar comprándote lo mismo.",
    note: "El peso es el de cada empresa dentro de su propio fondo, no el de tu cartera.",
    modes: {
      label: "Modo de vista",
      list: "Lista",
      matrix: "Matriz",
    },
    header: (funds: number, pairs: number): string =>
      `${funds} fondos · ${pairs} ${pairs === 1 ? "par" : "pares"}`,
    empty:
      "Hacen falta al menos dos fondos con composición importada y posición abierta. Arrastra el CSV de posiciones sobre la fila del fondo en Instrumentos. Un fondo sin composición queda fuera del cálculo, no cuenta como 0 %.",
    includeSold: "Incluir fondos vendidos",
    includeSoldHint:
      "Fondos con composición importada pero sin posición abierta hoy. Sirve para ver cuánto se solaparía algo que vendiste antes de recomprarlo.",
    shared: (count: number): string =>
      count === 1 ? "1 empresa en común" : `${count} empresas en común`,
    none: "Ninguna empresa en común: diversificación real entre estos dos.",
    summary: (shared: string, top: string, weight: string): string =>
      `${shared} · Mayor aporte: ${top} · ${weight}`,
  },
  rebalance: {
    title: "Rebalanceo por aportación",
    intro:
      "Dónde poner la próxima aportación para acercarte al objetivo sin vender nada. Vender tributa, aportar no.",
    amount: "Próxima aportación",
    threshold: "Umbral de desvío",
    noTarget:
      "Todavía no hay ningún objetivo vigente. Define tu plan de aportación en Objetivo y vuelve aquí.",
    goToTarget: "Ir a Objetivo",
    split: "Reparto sugerido",
    points: (value: string): string => `${value} pts`,
    totalDrift: {
      title: "Desvío total",
      now: "puntos ahora",
      after: "después de esta aportación",
    },
    hypothesis:
      "Es una sugerencia, no una orden: no se guarda nada ni se ejecuta ninguna compra.",
    columns: {
      instrument: "Instrumento",
      amount: "Aportar",
      current: "Valor actual",
      drift: "Desvío",
    },
    targetSuffix: (weight: string): string => `${weight} objetivo`,
    total: "Total repartido",
    overThreshold: (drift: string, threshold: string): string =>
      `Tu cartera acumula un ${drift} de desvío, por encima de tu umbral del ${threshold}.`,
    underThreshold: (drift: string, threshold: string): string =>
      `Tu cartera acumula un ${drift} de desvío, dentro de tu umbral del ${threshold}.`,
    driftHint:
      "Puntos porcentuales que separan el peso actual de cada línea de su peso objetivo: en negativo va por debajo, en positivo por encima. El total suma todas las distancias. El umbral es informativo: el reparto siempre rellena lo que va por debajo.",
    worsening: "Se aleja del objetivo",
    worseningHint:
      "Esta línea recibe aportación y aun así se aleja de su objetivo, porque otra posición del plan está sobreponderada y no se vende: el hueco que ocupa de más no se puede rellenar con dinero nuevo, solo diluir. Aportaciones mayores lo corrigen, y venderla tributaría.",
    unpriced: (names: string): string =>
      `Sin precio utilizable, así que quedan fuera del reparto: ${names}. Un precio que falta no es un valor de cero. Asígnales un símbolo en Instrumentos o, si ya lo tienen, pulsa «Refrescar precios» en Cartera antes de fiarte del reparto.`,
    offPlan: (count: number): string =>
      count === 1
        ? "1 posición fuera del plan"
        : `${count} posiciones fuera del plan`,
    offPlanNote:
      "Tienes posición y tu objetivo no las nombra. No reciben aportación: meter dinero ahí es cambiar de plan, y eso se hace en Objetivo.",
    empty:
      "Ninguna línea del objetivo se puede repartir todavía. Importa operaciones y sincroniza precios.",
  },
  setup: {
    done: "Hecho",
    pending: "Pendiente",
    progress: (have: number, need: number): string => `${have} de ${need}`,
    steps: {
      trades: { label: "Operaciones importadas" },
      prices: {
        label: "Precio de lo que tienes",
        action: "Ir a Instrumentos",
      },
      target: { label: "Un objetivo vigente", action: "Ir a Objetivo" },
      funds: {
        label: "Fondos con composición importada",
        action: "Ir a Instrumentos",
      },
    },
    screens: {
      summary: {
        title: "Tus operaciones ya están dentro",
        body: "Falta saber cuánto vale lo que tienes. Sin un precio, el valor, la rentabilidad, la asignación y las mayores posiciones no tienen nada que mostrar.",
      },
      exposure: {
        title: "Tu exposición real aparece aquí",
        body: "Desglosa lo que tienes, fondo a fondo, hasta cada empresa, metal o cripto que hay debajo. Para eso necesita posiciones con precio.",
      },
      currency: {
        title: "Tu exposición por divisa aparece aquí",
        body: "Agrupa lo que tienes por la divisa del mercado principal de cada valor, también dentro de tus fondos. Para eso necesita posiciones con precio.",
      },
      overlap: {
        title: "Hacen falta dos fondos para comparar",
        body: "Cuánto de dos fondos es la misma empresa. Arrastra el CSV de composición de cada fondo sobre su fila en Instrumentos. Un fondo sin composición queda fuera del cálculo, no cuenta como 0 %.",
      },
      rebalance: {
        title: "El reparto de tu aportación aparece aquí",
        body: "Reparte lo que vas a aportar entre las líneas de tu objetivo, empezando por las que más lejos están de su peso. Para eso necesita tu plan y lo que ya tienes, con precio.",
      },
      projection: {
        title: "La proyección de tu plan aparece aquí",
        body: "Remuestrea los meses que tus instrumentos ya han vivido para estimar dónde podría acabar la cartera si sigues aportando según tu plan.",
      },
    },
  },
  ingest: {
    open: "Importar operaciones",
    title: "Importar operaciones",
    steps: {
      file: "Fichero",
      mapping: "Símbolos",
      prices: "Precios",
      done: "Resumen",
    },
    stepOf: (current: number, total: number): string =>
      `Paso ${current} de ${total}`,
    previous: "Anterior",
    next: "Siguiente",
    finish: "Cerrar",
    volatile:
      "El fichero no sobrevive a un refresco de la página: si recargas ahora, vuelves al primer paso.",
    drop: "Arrastra aquí el CSV de tu bróker",
    choose: "Elegir fichero",
    dropHint:
      "Trade Republic o Kraken, tal cual lo descargas. El bróker se detecta por las columnas del fichero, no hace falta elegirlo.",
    unreadable: "No se ha podido leer el fichero.",
    unknownBroker:
      "No reconozco este export. Se espera un CSV de Trade Republic (con columna transaction_id) o de Kraken (con columna refid).",
    failed: "La importación ha fallado.",
    invalidEncoding:
      "El fichero no está en UTF-8: tiene bytes que no son texto. Descárgalo de nuevo desde el bróker, sin abrirlo ni guardarlo con otro programa. No se ha importado nada.",
    unparseable:
      "No se puede leer como un CSV separado por comas: tiene comillas sin cerrar o usa otro separador, como «;». Descárgalo de nuevo desde el bróker, sin abrirlo ni guardarlo con otro programa. No se ha importado nada.",
    missingColumn: (column: string): string =>
      `Al fichero le falta la columna ${column}. No se ha importado nada.`,
    rowRejected: (row: string, reason: string): string =>
      `Una fila no se puede leer (${row}: ${reason}), y Quoin necesita todas las de Kraken para comprobar los saldos. No se ha importado nada.`,
    invalidEvent: (date: string, type: string, currency: string): string =>
      `La operación ${type} del ${date} en ${currency} no cumple las reglas del registro. Es un fallo de Quoin al leer este export, no del fichero: no se ha importado nada.`,
    krakenLegacyExport:
      "Es un export antiguo de Kraken, sin la columna wallet, y Quoin solo lee el formato actual. Descarga uno nuevo desde Kraken e impórtalo. No se ha importado nada.",
    krakenBalanceMismatch: (
      asset: string,
      wallet: string,
      date: string,
    ): string =>
      `El saldo de ${asset} en «${wallet}» del ${date} no sale de las filas anteriores. Quoin no está leyendo este fichero como Kraken lo escribió, así que no se ha importado nada.`,
    analysing: "Analizando el fichero…",
    importing: "Importando…",
    retrying: "Valorando las recompensas y los intercambios…",
    brokerLabel: (broker: string): string =>
      broker === "kraken" ? "Kraken" : "Trade Republic",
    detected: (broker: string): string => `${broker} detectado`,
    change: "Cambiar",
    summary: {
      total: "Operaciones en el fichero",
      imported: "Nuevas",
      completed: "Completadas",
      sameOperation: "misma operación",
      sameId: "otra fila con el mismo identificador",
      rowTypes: ROW_TYPE_LABELS,
      completedHelp:
        "Ya estaban importadas, así que solo se ha añadido la parte que faltaba",
      corrected: "Corregidas",
      correctedHelp:
        "Ya estaban importadas, y este fichero trae un dato que les faltaba: la retención de unos intereses o que una compra fue en especie",
      duplicates: "Duplicadas",
      instruments: "Instrumentos",
      discarded: "Descartadas",
      errors: "Con error",
      errorsHelp:
        "Estas filas no se han importado. Corrige el fichero o descarga otro y vuelve a importarlo: lo ya registrado no se duplica.",
      rowErrors: ROW_ERROR_LABELS,
      rowNumber: (position: number): string => `fila ${position}`,
      none: "ninguna",
      reasons: DISCARD_REASON_LABELS,
      reasonHelp: DISCARD_REASON_HELP,
      details: (count: number): string =>
        count === 1 ? "1 operación" : `${count} operaciones`,
      pendingPrice: "Recompensas e intercambios pendientes de precio",
      pendingPriceNote:
        "Se valorarán después del paso de precios, volviendo a importar el fichero.",
      positionWarning:
        "Estas operaciones cambian tu saldo de ese activo y Quoin no las registra, así que su posición no las refleja y puede no cuadrar con la del bróker.",
      noticed: "Avisos",
      notices: NOTICE_LABELS,
      noticeHelp: NOTICE_HELP,
      noInstrument: "Sin instrumento",
    },
    nothingNew:
      "Nada nuevo que importar: todas las operaciones de este fichero ya estaban en el registro.",
    nothingToSave:
      "Nada que importar: ninguna operación de este fichero se puede guardar. Arriba se explica por qué.",
    confirmPending: "Continuar para valorar las recompensas y los intercambios",
    confirmCount: (count: number): string =>
      count === 1 ? "Importar 1 operación" : `Importar ${count} operaciones`,
    rateConflict: {
      title: (currencies: readonly string[]): string =>
        `El BCE publica ahora otro tipo para días ya guardados de ${currencies.join(", ")}, así que esa serie no se ha actualizado. Las operaciones en esa divisa de un día sin tipo guardado quedan aparte, sin tipo de cambio, y actualizar los tipos no lo resuelve mientras no coincidan.`,
    },
    appliesNow:
      "Las operaciones se guardan en el registro al pulsar. Los pasos siguientes solo añaden símbolos y precios: cerrar el asistente después no revierte la importación.",
    closeConfirm: {
      body: (count: number): string =>
        count === 1
          ? "Ya se ha importado 1 operación y se mantiene en el registro aunque cierres ahora."
          : `Ya se han importado ${count} operaciones y se mantienen en el registro aunque cierres ahora.`,
      hint: "Los símbolos que falten se asignan después en la columna Símbolo de Instrumentos.",
      keep: "Seguir con la importación",
      close: "Cerrar de todos modos",
    },
    map: {
      title: "Símbolos de cotización",
      intro:
        "Estos instrumentos no tienen aún símbolo, así que no se pueden valorar. Para un fondo o una acción, mapea la línea de Yahoo en euros de la plaza correcta. Para una cripto, su par de Kraken, como BTC/EUR. Comprueba el valor implícito antes de guardar.",
      warning:
        "Varias plazas cotizan en euros y aun así son otro fondo que replica el mismo índice, o el mismo fondo con otra proporción por participación. Compara el valor implícito con lo que dice tu bróker: la divisa sola no lo detecta, la magnitud sí.",
      placeholder: "VWCE.DE, BTC/EUR…",
      verify: "Verificar",
      verifying: "Verificando…",
      save: "Usar este símbolo",
      saving: "Guardando…",
      saved: "Guardado",
      invalid: "Símbolo no válido.",
      noQuote: (symbol: string): string =>
        `Yahoo no devuelve precio para ${symbol}. Prueba otra plaza (.DE, .MI, .PA, .AS).`,
      noQuoteCrypto: (symbol: string, code: string): string =>
        `No hay precio para ${symbol}. Para una cripto, usa su par de Kraken, ${code}/EUR, o ${code}/USD si no tiene línea en euros, que se valora con el tipo del BCE. Comprueba el valor implícito antes de guardar.`,
      price: "Precio",
      impliedValue: "Valor implícito",
      quantity: "Unidades",
      stale:
        "La marca de tiempo es antigua: casi siempre significa que es la plaza equivocada, o una muy ilíquida.",
      trades: "Tus últimas operaciones frente al cierre del símbolo",
      tradeLine: (
        date: string,
        traded: string,
        close: string,
        deviation: string,
      ): string =>
        `${date}: operaste a ${traded}, el símbolo cerró a ${close} (${deviation})`,
      tradesOff:
        "Tus operaciones y los cierres de este símbolo no cuadran: casi siempre es otra plaza u otra clase del fondo. Prueba otra cotización antes de guardar.",
      noTrades:
        "No hay cierres de este símbolo en las fechas de tus operaciones, así que no se pueden comparar.",
      noDailyHistory:
        "Yahoo no tiene histórico diario de este símbolo. Busca su ticker en una bolsa en euros (.DE, .AS…).",
      noDailyHistoryCrypto: (code: string): string =>
        `No hay histórico diario de este símbolo. Para una cripto, usa su par de Kraken, ${code}/EUR, o ${code}/USD si no tiene línea en euros, que se valora con el tipo del BCE. Comprueba el valor implícito antes de guardar.`,
      hasHistory:
        "Este instrumento ya tiene precios guardados. Cambia su símbolo en la columna Símbolo de Instrumentos: allí se descarga el histórico nuevo antes de borrar el anterior.",
      pending: (count: number): string =>
        count === 1
          ? "1 instrumento sin símbolo"
          : `${count} instrumentos sin símbolo`,
      none: "Todos los instrumentos importados ya tienen símbolo.",
      mapped: (done: number, total: number): string =>
        `${done} de ${total} mapeados`,
      canContinue:
        "Puedes continuar sin mapearlos todos: los que falten se asignan después en la columna Símbolo de Instrumentos, que también descarga su histórico.",
    },
    prices: {
      title: "Precios",
      intro:
        "Se descarga el histórico diario y, después, la cotización de hoy. Hacen falta las dos: la sesión más reciente llega sin cierre en el histórico y solo la cotización en vivo la completa.",
      range: "Histórico",
      rangeHint:
        "El histórico alimenta las proyecciones: por debajo de 60 meses la pantalla de Proyección no muestra ningún número.",
      run: "Descargar precios",
      running: "Descargando precios…",
      invalid: "Rango no válido.",
      nothing: "Ningún instrumento nuevo con símbolo que actualizar.",
    },
    done: {
      title: "Resumen de la importación",
      rewardsNeedMapping:
        "Algunas recompensas o intercambios siguen sin valorar porque su activo no tiene símbolo. Vuelve al paso de mapeo, asígnale uno y continúa: el asistente descargará sus precios y volverá a importar el fichero.",
      recovered: (count: number): string =>
        count === 1
          ? "1 recompensa o intercambio recuperado al valorarlo con los precios descargados"
          : `${count} recompensas e intercambios recuperados al valorarlos con los precios descargados`,
      imported: (count: number): string =>
        count === 1
          ? "1 operación importada"
          : `${count} operaciones importadas`,
      corrected: (count: number): string =>
        count === 1
          ? "1 operación ya importada, corregida"
          : `${count} operaciones ya importadas, corregidas`,
      duplicates: (count: number): string =>
        count === 1 ? "1 duplicada omitida" : `${count} duplicadas omitidas`,
      discarded: (count: number): string =>
        count === 1
          ? "1 operación descartada"
          : `${count} operaciones descartadas`,
      candles: (count: number): string =>
        count === 1 ? "1 precio histórico" : `${count} precios históricos`,
      synced: (count: number): string =>
        count === 1 ? "1 cotización de hoy" : `${count} cotizaciones de hoy`,
      unmapped: (count: number): string =>
        count === 1
          ? "1 instrumento sigue sin símbolo y no se puede valorar."
          : `${count} instrumentos siguen sin símbolo y no se pueden valorar.`,
      staleWarning: (count: number): string =>
        count === 1
          ? "1 símbolo ha devuelto una cotización antigua: revisa la plaza."
          : `${count} símbolos han devuelto cotizaciones antiguas: revisa las plazas.`,
      unavailable: (names: string): string =>
        `No se ha podido consultar la fuente de precios de ${names}. Inténtalo de nuevo con «Refrescar precios» en Cartera.`,
    },
  },
  holdings: {
    drop: "Arrastra aquí el CSV o Excel de posiciones del fondo",
    dropHint:
      "Sirve el fichero tal cual lo descargas del emisor, CSV o .xlsx: no hace falta limpiarlo ni convertirlo.",
    unreadable: "No se ha podido leer el fichero.",
    saveFailed: "El fichero se ha leído bien, pero ha fallado al guardar.",
    qualifier: (column: string): string =>
      `Un mismo código de cotización puede ser dos empresas en plazas distintas, así que se distinguen por «${column}».`,
    leaves: "posiciones detectadas",
    covered: "Cubierto",
    residual: "Residuo",
    asOf: "Fecha del dato:",
    asOfUnconfirmed:
      "Sin fecha en el fichero: se guardará hoy, sin confirmar. Elige un día para confirmarlo.",
    asOfAmbiguous: (text: string): string =>
      `En el fichero pone «${text}», que puede leerse de dos maneras.`,
    identical: (date: string): string =>
      `La composición es idéntica a la guardada (fecha ${date}).`,
    identicalDateOnly: "Si la guardas, solo cambia la fecha.",
    identicalNothing: "Si la guardas, no cambia nada.",
    futureDay: "La fecha no puede ser posterior a hoy.",
    invalidDay: "La fecha no es válida.",
    folded: (count: number): string =>
      count === 1
        ? "1 fila sin identidad va al residuo"
        : `${count} filas sin identidad van al residuo`,
    negativeResidual:
      "El residuo es negativo porque el fondo lleva caja negativa: sus posiciones suman más del 100 %. No es un error.",
    columns: {
      identity: "Identidad",
      name: "Nombre",
      weight: "Peso",
    },
    detected: "Detectado",
    correct: "No es correcto",
    showing: (shown: number, total: number): string =>
      `Primeras ${shown} de ${total}, por peso`,
    showAll: (total: number): string => `Ver las ${total}`,
    showLess: "Ver menos",
    filter: "Buscar por nombre o identidad…",
    noMatches: "Ninguna coincide.",
    confirm: "Importar",
    importing: "Importando…",
    cancel: "Cancelar",
    replaces: "Sustituye la composición anterior de este fondo.",
    summary: (count: number, covered: string): string =>
      `${count} posiciones · ${covered}`,
    none: "Sin composición",
    import: "Importar composición",
    onlyEquityFunds: "Solo para fondos de renta variable.",
    notAFund: "Este instrumento no es un fondo de renta variable.",
  },
  instruments: {
    title: "Instrumentos",
    intro: "Símbolo, categoría, TER y composición de cada uno.",
    why: "Por qué hay que clasificar los fondos",
    whyBody:
      "Tu bróker no dice qué es realmente cada fondo: Trade Republic etiqueta como FUND tanto un ETF de renta variable como un ETC de oro físico. Las acciones y la cripto se resuelven solas por su tipo. Los ETC y los fondos de bonos los clasificas aquí, una sola vez. Esta clasificación vive solo en tu base de datos local y la ingesta nunca la pisa.",
    pending: {
      label: "Pendientes",
      noSymbol: {
        label: "Sin símbolo de precio",
        sub: "Queda fuera del valor",
      },
      noComposition: {
        label: "Fondo sin composición",
        sub: "No entra en la exposición real",
      },
      noTer: { label: "Fondo sin TER", sub: "No cuenta en el coste del TER" },
      unclassified: {
        label: "Sin clasificar",
        sub: "No entra en la asignación",
      },
    } satisfies Record<PendingKind | "label", unknown>,
    status: {
      complete: "Completo",
      closed: "Cerrado",
      noSymbol: "sin símbolo",
      noComposition: "sin composición",
      noTer: "sin TER",
      unclassified: "sin clasificar",
    } satisfies Record<PendingKind | "complete" | "closed", string>,
    filters: {
      label: "Filtro",
      all: "Todos",
      pending: "Con algo pendiente",
      held: "Con posición",
      closed: "Cerrados",
      noThesis: "Sin tesis",
    },
    search: "Buscar",
    noMatch: "Ningún instrumento coincide.",
    openRow: (name: string): string => `Editar ${name}`,
    rowHint:
      "Pulsa un instrumento para editar su símbolo, categoría, TER, tesis y composición.",
    edit: {
      title: (name: string): string => `Editar ${name}`,
      category: "Categoría",
      categoryHint:
        "Para la asignación y la exposición real. Las acciones y la cripto se clasifican solas.",
      leaf: "Hoja",
      ter: "TER",
      terHint: "Coste anual del fondo, de su ficha.",
      thesis: "Tesis",
      hedged: "Cubierto a euro",
      hedgedOn: "Sí",
      hedgedOff: "No",
      hedgedYes:
        "Cuenta en euros: la cobertura neutraliza la divisa de lo que tiene dentro.",
      hedgedNo: "Cuenta en la divisa de lo que tiene dentro.",
      composition: "Composición",
      replace: "Sustituir",
      openPage: "Ver ficha",
      cancel: "Cancelar",
    },
    unmappedHint: (count: number): string =>
      count === 1
        ? "1 instrumento sigue con el valor por defecto y queda sin desglosar."
        : `${count} instrumentos siguen con el valor por defecto y quedan sin desglosar.`,
    columns: {
      instrument: "Instrumento",
      exposure: "Exposición",
      leaf: "Hoja",
      resolvesTo: "Se resuelve como",
      composition: "Composición",
      symbol: "Símbolo",
      ter: "TER %",
      hedged: "Divisa",
      thesis: "Tesis",
      held: "Valor",
      status: "Estado",
    },
    hedgedShort: "Cubierta",
    thesisHint:
      "La tesis dice por qué tienes el instrumento, no qué es: eso lo dice la exposición. Cambia cuando cambia tu razonamiento, así que vive aquí y no en la operación que lo compró.",
    autoOption: (kind: string): string => `Auto: ${kind}`,
    leafPlaceholder: "XAU, BTC…",
    leafRequired: "Esta clase necesita una hoja (p. ej. XAU).",
    terInvalid:
      "El TER va en porcentaje anual, entre 0 y 5. Un 0,22 % se escribe 0,22.",
    invalid: "Datos no válidos.",
    save: "Guardar",
    saving: "…",
    saved: "Guardado",
    closed: "Cerrada",
    noSymbol: "Sin símbolo",
    noDailyHistory:
      "Este símbolo no tiene histórico diario. Vuelve a descargarlo o cambia el símbolo por su ticker en una bolsa en euros.",
    noDailyHistoryCrypto: (code: string): string =>
      `Este símbolo no tiene histórico diario. Para una cripto, usa su par de Kraken, ${code}/EUR, o ${code}/USD si no tiene línea en euros, que se valora con el tipo del BCE. Comprueba el valor implícito antes de guardar.`,
    obsoleteVenues:
      "Esta composición se importó con códigos de país antiguos y no se fusiona con otros fondos. Vuelve a soltar su archivo en esta fila.",
    resolves: RESOLVES_LABELS,
    history: {
      title: "Símbolo de precio",
      source: (source: string, count: string, start: string | null): string =>
        start === null
          ? `${source} · sin cierres`
          : `${source} · ${count} cierres desde el ${start}`,
      rebuildOne: "Rehacer histórico",
      assign: "Usar este símbolo",
      change: "Cambiar a este símbolo",
      redownload: (symbol: string): string => `${REDOWNLOAD} de ${symbol}`,
      range: "Histórico",
      confirmReplace: (symbol: string): string =>
        `Se descargará el histórico diario de ${symbol} y la cotización de hoy. Si llegan velas, sustituyen a los precios guardados desde la primera. Con el mismo símbolo, los anteriores se conservan, y con uno nuevo se borran. Si no llega ninguna, no se toca nada. Las operaciones no cambian.`,
      lost: (cutoff: string, earliest: string): string =>
        `Este rango empieza el ${cutoff} y tu histórico actual el ${earliest}: se perderán los precios anteriores al ${cutoff}.`,
      confirm: "Confirmar",
      cancel: "Cancelar",
      running: "Descargando…",
      done: (count: number, first: string): string =>
        count === 1
          ? `1 precio descargado desde el ${first}.`
          : `${count} precios descargados desde el ${first}.`,
      total: (count: number, start: string): string =>
        `En total, ${count} desde el ${start}.`,
      noLive:
        "La fuente no ha dado cotización de hoy: pulsa «Refrescar precios» en Cartera más tarde.",
      noHistory: (symbol: string): string =>
        `No hay histórico diario de ${symbol}. Para un fondo o una acción, busca su ticker en una bolsa en euros (.DE, .AS…). Para una cripto, su par de Kraken, como BTC/EUR. No se ha tocado nada.`,
      failed: "La descarga ha fallado. No se ha tocado nada.",
      rebuild: "Rehacer todos los históricos",
      rebuildConfirm: (count: number): string =>
        `Se volverá a descargar el histórico diario de ${count === 1 ? "1 instrumento" : `${count} instrumentos`} con símbolo, uno tras otro. Cada uno solo se sustituye si su fuente devuelve velas, lo anterior a la primera vela se conserva y las operaciones no se tocan. Si sales de esta pantalla se detiene, pero lo ya rehecho se queda.`,
      rebuilding: (done: number, total: number): string =>
        `Rehaciendo ${done} de ${total}…`,
      rebuilt: (done: number, total: number): string =>
        `${done} de ${total} históricos rehechos.`,
      rebuildFailed: "No se han podido rehacer:",
      coarse: (count: number, names: string): string =>
        count === 1
          ? `${names} tiene velas semanales o mensuales de descargas antiguas. Rehaz su histórico para tener precios diarios.`
          : `${count} instrumentos tienen velas semanales o mensuales de descargas antiguas: ${names}. Rehaz sus históricos para tener precios diarios.`,
    },
    empty: {
      title: "Sin instrumentos todavía",
      body: "Cada instrumento aparece aquí al importar sus operaciones. Importa el CSV de tu bróker para empezar.",
    },
    sync: {
      action: "Refrescar precios",
      syncing: (done: number, total: number): string =>
        `Sincronizando precios… ${done} de ${total}`,
      nothing: "Ningún instrumento tiene símbolo de cotización todavía.",
      done: (updated: number, total: number): string =>
        `${updated} de ${total} ${total === 1 ? "precio actualizado" : "precios actualizados"}`,
      candles: (count: number): string =>
        count === 1
          ? "1 cierre diario recuperado"
          : `${count} cierres diarios recuperados`,
      failedList: "No se han podido actualizar:",
      problem: {
        "no-quote": "sin respuesta",
        stale: "cotización caducada",
        unavailable: "no se ha podido consultar la fuente de precios",
        error: "error inesperado",
      },
      unmappedOpen: (count: number): string =>
        count === 1
          ? "1 posición abierta sin símbolo"
          : `${count} posiciones abiertas sin símbolo`,
      unmappedClosed: (count: number): string =>
        count === 1 ? "1 cerrada sin símbolo" : `${count} cerradas sin símbolo`,
      unmappedAction: "Asígnalo en la columna Símbolo.",
    },
  },
  target: {
    title: "Objetivo",
    intro: "Cuánto quieres aportar cada mes a cada instrumento.",
    versionsAbout: "Cómo funcionan las versiones",
    versionsBody:
      "Los importes son el dato y el peso se deriva de ellos. Un objetivo no se edita: cuando el plan cambia, guardas una versión nueva con su fecha de vigencia, para que siga sabiéndose qué objetivo estaba vigente en cada fecha.",
    readNote: "Leer la nota entera",
    noteTitle: (name: string): string => `Nota de «${name}»`,
    none: {
      title: "Aún no tienes objetivo",
      body: "Escribe abajo cuánto quieres aportar cada mes a cada instrumento. Puede nombrar instrumentos que todavía no has comprado. Con él se calculan el reparto de cada aportación y la proyección.",
    },
    notYetActive: {
      title: "Ningún objetivo vigente hoy",
      body: "Las versiones guardadas entran en vigor más adelante. Aparecerán aquí desde su fecha de vigencia.",
    },
    activeFrom: (date: string): string => `Vigente desde el ${date}`,
    columns: {
      instrument: "Instrumento",
      amount: "Importe mensual",
      weight: "Peso objetivo",
      realWeight: "Peso real",
    },
    realWeightHint:
      "Lo que pesa hoy cada línea entre las del plan, por su valor de mercado. Suma 100 % entre ellas; lo que tienes fuera del plan no entra.",
    offPlanShare: (share: string, count: number): string =>
      `${share} de la cartera está fuera del plan (${count} ${count === 1 ? "posición" : "posiciones"}).`,
    seeRebalance: "Ver el rebalanceo",
    total: "Total mensual",
    notHeld: "Sin posición todavía",
    notImported: "Aún sin importar",
    history: {
      title: "Versiones",
      active: "Vigente",
      summary: (lines: number, total: string): string =>
        `${lines} ${lines === 1 ? "línea" : "líneas"} · ${total} al mes`,
      delete: "Eliminar",
      deleting: "…",
      deleteTitle: "Eliminar versión",
      confirmDelete: (name: string, day: string, active: boolean): string =>
        `Se eliminará «${name}», vigente desde el ${day}.${active ? " Es la versión en vigor: pasará a regir la anterior, si la hay." : ""} No se puede deshacer.`,
      cancel: "Cancelar",
      empty: "Sin versiones.",
      startFrom: "Partir de esta",
    },
    form: {
      title: "Nueva versión",
      name: "Nombre",
      namePlaceholder: "Plan de aportación",
      activeFrom: "Vigente desde",
      note: "Nota",
      notePlaceholder: "Por qué cambia el plan",
      lines: "Líneas",
      linesHint:
        "Una por línea: identificador del instrumento e importe mensual. Puedes incluir un instrumento que aún no tengas en cartera.",
      linesPlaceholder: "IE00TEST0001 300\nIE00TEST0002 75",
      submit: "Guardar versión",
      saving: "Guardando…",
      invalid: "Datos no válidos.",
      idMismatch: (pairs: string): string =>
        `No se ha guardado nada. Estos identificadores no coinciden con los importados: ${pairs}. Una línea se une a su instrumento por identificador exacto, así que nunca resolverían.`,
      saveFailed: "No se ha podido guardar la versión.",
      dayTaken: (name: string, day: string): string =>
        `No se ha guardado nada. «${name}» ya entra en vigor el ${day}, y cada día admite una sola versión. Bórrala primero si esta la sustituye.`,
    },
  },
  projection: {
    title: "Proyección",
    intro:
      "Si sigues aportando según tu plan vigente, dónde podría acabar la cartera.",
    noTarget:
      "No hay ningún objetivo vigente que proyectar. Define tu plan de aportación en Objetivo y vuelve aquí.",
    fromTarget: "Simula tu plan actual",
    noHistory:
      "Ninguna línea de tu plan tiene histórico de precios, así que no hay nada que remuestrear. Asígnales un símbolo en la columna Símbolo de Instrumentos: al guardarlo se descarga su histórico.",
    noWindow: `Las líneas de tu plan no comparten ni un solo mes de histórico, así que no hay ventana común que remuestrear. Amplía el histórico más corto en Instrumentos con «${REDOWNLOAD}» y un rango más largo.`,
    thinWindow: {
      title: "Sin cifras todavía: la ventana es demasiado corta",
      body: (months: number, minimum: number, instrument: string): string =>
        `Tus líneas comparten ${months} ${months === 1 ? "mes" : "meses"} de histórico y hacen falta ${minimum}. La ventana la recorta ${instrument}, que es la que menos historial tiene.`,
      why: (months: number, years: number): string =>
        `No es un aviso que puedas saltarte: remuestrear ${months} meses de un tramo de mercado concreto y componerlos ${years * 12} meses hacia delante no proyecta tu cartera, extrapola ese tramo. Un número así se lee como una previsión por mucho que lleve una nota debajo, y decidir cuánto aportas sobre él sería decidirlo sobre esos ${months} meses.`,
      fix: (instrument: string): string =>
        `En Instrumentos, abre ${instrument} y pulsa «${REDOWNLOAD}» con un rango más largo (por defecto son 5 años). En cuanto la ventana llegue al mínimo, la pantalla da cifras.`,
    },
    form: {
      title: "Parámetros",
      horizon: "Horizonte (años)",
      contribution: "Aportación mensual",
      goal: "Objetivo (opcional)",
      goalPlaceholder: "1.000.000",
      submit: "Proyectar",
      detail: "Ver más detalle",
      detailHint:
        "Añade los cuartiles (percentiles 25 y 75) a las cifras. No vuelve a simular: son dos lecturas más de la misma distribución ya calculada.",
    },
    figures: {
      median: (years: number): string =>
        `Escenario mediano a ${years === 1 ? "1 año" : `${years} años`}`,
      range: "Rango probable (p10–p90)",
      quartiles: "Cuartiles (p25–p75)",
      probability: "Probabilidad de llegar al objetivo",
      medianHint:
        "Percentil 50: la mitad de las simulaciones acaba por encima y la mitad por debajo. Es la mediana, no un promedio.",
      rangeHint:
        "Ocho de cada diez simulaciones acaban dentro de este rango: una de cada diez por debajo y otra por encima. La cifra alta es la menos firme: es la que se estima con menos caminos.",
      quartilesHint:
        "La mitad de las simulaciones acaba dentro de este rango. No vuelve a simular: son dos lecturas más de la misma distribución.",
      probabilityHint: (amount: string): string =>
        `Parte de los caminos simulados que acaban el horizonte en ${amount} o más.`,
      real: (amount: string): string => `${amount} en euros de hoy`,
      realRange: (low: string, high: string): string =>
        `${low} – ${high} en euros de hoy`,
      noReal: `Sin datos de IPC no se puede expresar en euros de hoy. Para tenerlos, ${REFRESH_CPI}.`,
    },
    chart: {
      label: (low: string, median: string, high: string): string =>
        `Abanico de escenarios: al final del horizonte, entre ${low} y ${high}, con la mediana en ${median}`,
      median: "Mediana",
      band: "p10–p90",
      contributed: "Lo que aportas",
      goal: (amount: string): string => `Objetivo ${amount}`,
    },
    offPlan: {
      summary: (amount: string, count: number): string =>
        `${amount} en ${count} ${count === 1 ? "posición" : "posiciones"} fuera del plan`,
      show: "Ver cuáles",
    },
    how: {
      body: "Se sortean meses reales de la historia de tus activos, con los pesos de tu plan, miles de veces. Cada camino es un futuro posible, y el abanico muestra dónde cae la mayoría.",
      contributed: "Aportarás",
      contributedHint:
        "Lo que ya tienes simulado más todas las aportaciones del horizonte.",
      window: "Ventana de historia usada",
      paths: "Caminos simulados",
      more: "Más sobre el cálculo",
    },
    method: {
      title: "Cómo se ha calculado",
      resample:
        "No es una previsión: es un remuestreo de los meses que tus propios instrumentos ya han vivido. Por eso responde con un rango y no con una cifra: una única línea fingiría conocer el futuro.",
      window: (months: number, instrument: string): string =>
        `Se remuestrean ${months} meses de histórico, la ventana que comparten todas las líneas del plan. La recorta ${instrument}, que es la que menos historial tiene: rellenar los meses que le faltan sería inventarlos.`,
      drift: (annual: string, years: number): string =>
        `Esa ventana compone un ${annual} anual, y es la deriva que el remuestreo extrapola ${years} ${years === 1 ? "año" : "años"} hacia delante. Si te parece alta para un plazo largo, lo es: mira ese número antes que el titular.`,
      simulations: (count: number, seed: number): string =>
        `${count} simulaciones, semilla ${seed}: los mismos datos dan siempre el mismo resultado.`,
      tailNoise: (simulations: number, months: number): string =>
        `De las tres cifras, la del escenario bueno es la menos firme: cambiando solo la semilla se mueve unas cuatro veces más que las otras dos. No es la ventana quien la limita, porque las tres se estrechan al mismo ritmo al subir las simulaciones. Lo que pasa es que una cola se estima con muchos menos caminos que la mediana. Se arregla con más simulaciones, solo que hace falta más de un orden de magnitud sobre las ${simulations} de aquí, y eso encarecería cada respuesta a un objetivo. Sería reproducibilidad, no acierto: lo que limitan ${months} meses de muestra es la exactitud de las tres cifras a la vez, no la firmeza de esta.`,
      inflation: (annual: string): string =>
        `El importe en euros de hoy descuenta un ${annual} anual, la media histórica del IPC. No hay IPC futuro, así que se asume que la inflación también se parece a su pasado.`,
      fixedWeights:
        "Los pesos del plan se mantienen fijos durante todo el horizonte y las aportaciones entran a principio de mes.",
      twoPots: (offPlan: string): string =>
        `La parte de fuera del plan que llega a la ventana (${offPlan}) se simula aparte, con sus propios rendimientos y sin recibir aportaciones, porque prestarle la varianza del plan a otra cosa sería inventarse su riesgo. Ambos botes avanzan sobre el mismo mes sorteado, así que un mal mes lo es para toda la cartera a la vez.`,
      allOffPlanExcluded:
        "El bote de fuera del plan queda vacío, y no porque no tengas nada fuera del plan: es que nada de lo que tienes ahí llega a la ventana, así que todo ello queda sin simular.",
      noOffPlan:
        "Todo lo que tienes en cartera lo nombra el plan, así que no hay nada que simular aparte.",
    },
    excluded: (names: string, coverage: string): string =>
      `Sin histórico de precios, así que quedan fuera de la simulación: ${names}. Los pesos restantes se reparten el 100 %, de modo que lo proyectado es el ${coverage} de tu plan, no el plan entero. Descarga su histórico en Instrumentos con «${REDOWNLOAD}» antes de fiarte del rango.`,
    unsimulated: (names: string, amount: string): string =>
      `${amount} en posiciones fuera del plan con menos histórico que la ventana: ${names}. No entran en las cifras de arriba ni se suman al final. Congelarlas veinte años a un 0 % sería una afirmación tan falsa como prestarles el rendimiento del plan. Que el plan fije la ventana es lo que evita que una compra reciente la encoja para todo lo demás.`,
    unpriced: (count: number): string =>
      count === 1
        ? "1 posición sin precio utilizable queda fuera del valor de partida. Un precio que falta no es un valor de cero."
        : `${count} posiciones sin precio utilizable quedan fuera del valor de partida. Un precio que falta no es un valor de cero.`,
    goal: {
      title: (amount: string): string => `Para llegar a ${amount}`,
      contribution: (amount: string, years: number): string =>
        `Aportando ${amount} al mes, el escenario central alcanza el objetivo en ${years === 1 ? "1 año" : `${years} años`}.`,
      contributionUnreachable:
        "No hay aportación mensual que lleve el escenario central hasta ahí en este horizonte. Alarga el plazo o baja el objetivo.",
      horizon: (amount: string, horizon: string): string =>
        `Con ${amount} al mes, el escenario central llega al objetivo en ${horizon}.`,
      horizonNow: "Ya lo has alcanzado: tu cartera vale más que el objetivo.",
      horizonUnreachable:
        "Con esa aportación el escenario central no llega al objetivo ni en un siglo.",
      caveat:
        "Ambas respuestas apuntan a la mediana. Que el escenario central llegue no significa que vayas a llegar: la mitad de las simulaciones acaban por debajo.",
    },
    horizonLabel: (months: number): string => {
      const years = Math.floor(months / 12);
      const rest = months % 12;
      const y = years === 1 ? "1 año" : `${years} años`;
      const m = rest === 1 ? "1 mes" : `${rest} meses`;
      if (years === 0) return m;
      if (rest === 0) return y;
      return `${y} y ${m}`;
    },
    hypothesis:
      "Es una simulación, no una promesa: no se guarda nada y ningún rendimiento pasado obliga al futuro.",
  },
  movements: {
    title: "Movimientos",
    summary: (count: number, net: string): string =>
      `${count} ${count === 1 ? "movimiento" : "movimientos"} · ${net} de flujo neto`,
    columns: {
      date: "Fecha",
      type: "Tipo",
      instrument: "Instrumento",
      quantity: "Uds",
      price: "Precio",
      costs: "Costes",
      amount: "Importe",
    },
    types: {
      BUY: "Compra",
      SELL: "Venta",
      DIVIDEND: "Dividendo",
      DEPOSIT: "Ingreso",
      WITHDRAWAL: "Retirada",
      INTEREST: "Intereses",
    },
    inKindTypes: {
      BUY: "Compra en especie",
      DIVIDEND: "Recompensa",
    },
    empty: "Sin movimientos.",
    emptyScreen: {
      title: "Sin movimientos todavía",
      body: "Importa el CSV de tu bróker (Trade Republic o Kraken) para ver aquí el registro completo.",
    },
    amountHint:
      "El importe es el flujo de caja real: comisiones incluidas y retenciones descontadas.",
    swapType: "Permuta",
    swapAmountLabel: "No ha entrado ni salido dinero: es una permuta",
    swapNote:
      "En una permuta el importe es el valor de mercado de lo entregado o de lo recibido. No ha entrado ni salido dinero, así que no cuenta en el flujo neto.",
    noRateLabel: "sin tipo",
    noRate: (currency: string): string =>
      `Esta operación está en ${currency} y no tiene tipo de cambio a euros, así que no se ha podido valorar y no cuenta en ninguna cifra.`,
    totals: {
      label: (year: number): string => `Totales de ${year}`,
      contributed: (year: number): string => `Aportado en ${year}`,
      contributedHint:
        "Lo mismo que «Total aportado», solo con las compras de ese año: lo que salió del banco, comisiones incluidas. Lo recibido en especie no cuenta.",
      withdrawn: (year: number): string => `Retirado en ${year}`,
      income: "Dividendos e intereses",
      fees: "Comisiones",
    },
    filters: {
      type: "Tipo de movimiento",
      types: {
        all: "Todos",
        buys: "Compras",
        sells: "Ventas",
        dividends: "Dividendos",
        interest: "Intereses",
        cash: "Ingresos y retiradas",
      },
      broker: "Bróker",
      allBrokers: "Bróker: todos",
      year: "Año",
      allYears: "Todos los años",
      instrument: (name: string): string => `Solo ${name}`,
      clearInstrument: "Quitar el filtro de instrumento",
      noMatch: "Ningún movimiento coincide con los filtros.",
    },
    brokers: {
      "trade-republic": "Trade Republic",
      kraken: "Kraken",
    },
    monthNet: "Neto del mes",
    export: "Exportar",
    exportHint:
      "«Exportar» descarga en CSV los movimientos que se ven con los filtros actuales, con las cabeceras en inglés, los importes en euros y el punto como separador decimal, para que cualquier hoja de cálculo lo lea igual en cualquier idioma.",
  },
  portfolio: {
    title: "Cartera",
    summary: (count: number, invested: string): string =>
      `${count} ${count === 1 ? "posición" : "posiciones"} · ${invested} de coste`,
    columns: {
      name: "Instrumento",
      type: "Tipo",
      quantity: "Cantidad",
      price: "Precio",
      averageCost: "Precio medio",
      costBasis: "Coste",
      marketValue: "Valor",
      unrealizedPnL: "Resultado",
      returnPct: "%",
      weight: "Peso",
    },
    returnPct: "Rentabilidad",
    returnPctHint:
      "El resultado latente sobre el coste de lo que tiene precio. Lo que no tiene precio queda fuera de las dos cifras.",
    groups: {
      equity: "Renta variable",
      bonds: "Renta fija",
      crypto: "Cripto",
      commodities: "Materias primas",
      unclassified: "Sin clasificar",
    },
    groupCount: (count: number): string =>
      `${count} ${count === 1 ? "posición" : "posiciones"}`,
    view: {
      category: "Categoría",
      allCategories: "Todas",
      grouping: "Agrupar",
      byCategory: "Por categoría",
      ungrouped: "Sin agrupar",
      search: "Buscar",
      noMatch: "Ninguna posición coincide.",
    },
    detail: {
      isin: "ISIN",
      currency: "Divisa",
      assetClass: "Clase de activo",
      realizedPnL: "Resultado realizado",
      firstTrade: "Primera compra",
      lastTrade: "Última operación",
      tradeCount: "Nº de operaciones",
    },
    updatedAt: (relative: string): string => `Actualizado ${relative}`,
    noPrices:
      "Sin precios. Pulsa «Refrescar precios» o asigna en Instrumentos los símbolos que falten.",
    value: (amount: string): string => `${amount} valor`,
    empty: {
      title: "Sin posiciones todavía",
      body: "Importa el CSV de tu bróker (Trade Republic o Kraken) para empezar a seguir tu cartera.",
    },
    error: {
      title: "No se pudieron cargar las posiciones",
      body: "Comprueba la fuente de datos y vuelve a intentarlo.",
      retry: "Reintentar",
      sources: "Fuentes de datos",
      lastAttempt: (time: string): string =>
        `Último intento a las ${time} · sin cambios en tu cartera`,
    },
    expandLabel: "Ver detalle",
    sort: {
      by: (column: string): string => `Ordenar por ${column}`,
      asc: "orden ascendente",
      desc: "orden descendente",
    },
  },
  realized: {
    title: "Realizado",
    about: "Sobre el resultado realizado",
    views: {
      label: "Vista",
      sales: "Ventas",
      tax: (territory: string): string => `Fiscal (${territory})`,
    },
    intro:
      "Cada venta cerrada, con el coste que consumió en el momento de venderla. Las comisiones de compra ya van dentro del coste y las de venta se restan del bruto.",
    avcoWarning:
      "Cálculo AVCO (coste medio ponderado), el mismo criterio que la cartera. No coincide con el criterio fiscal FIFO: en la declaración cada venta se empareja con las compras más antiguas, así que el resultado por operación será otro.",
    resultNoun: "Resultado realizado",
    stats: {
      gains: "Ganancias",
      losses: "Pérdidas",
      count: "Ventas",
      winners: "Con ganancia",
    },
    columns: {
      date: "Fecha",
      name: "Instrumento",
      quantity: "Uds",
      price: "Precio",
      grossAmount: "Bruto",
      fees: "Comisiones",
      costBasis: "Coste",
      realizedPnL: "Resultado",
      returnPct: "%",
      holdingDays: "Días",
    },
    days: (count: number): string => `${count} d`,
    sales: (count: number): string =>
      `${count} ${count === 1 ? "venta" : "ventas"}`,
    total: "Total",
    continued: "continúa",
    empty: {
      title: "Sin ventas todavía",
      body: "Cuando vendas algo, aquí aparecerá el resultado de cada operación.",
    },
    fiscal: {
      about: "Sobre el criterio fiscal",
      intro: {
        bizkaia:
          "Mismas ventas, con criterio FIFO en vez de AVCO, que es el que exige la declaración foral de Bizkaia (NF 13/2013) y no el de la pestaña de Ventas. El coste de adquisición de cada lote se actualiza con los coeficientes del art. 45.2 según su año de compra, también cuando el resultado es pérdida. Las pérdidas con recompra en los dos meses anteriores o posteriores se difieren según el Art. 43 (letra g para valores homogéneos y, en las transmisiones desde el 1 de enero de 2025, letra i para criptoactivos del mismo tipo), en la proporción recomprada, y se integran cuando se transmiten los recomprados. La compensación con años anteriores sigue el Art. 66. La aritmética de la recompra sigue las consultas de la DGT V1403-21, V1117-21 y V3282-18 sobre la norma estatal paralela, que no vinculan a la Hacienda Foral.",
        gipuzkoa:
          "Mismas ventas, con criterio FIFO en vez de AVCO, que es el que exige la declaración foral de Gipuzkoa (NF 3/2014) y no el de la pestaña de Ventas. El coste de adquisición de cada lote se actualiza con los coeficientes del art. 45.2 según su año de compra, también cuando el resultado es pérdida. Las pérdidas con recompra en los dos meses anteriores o posteriores se difieren según el Art. 43 (letra g para valores homogéneos y, en las transmisiones desde el 1 de enero de 2025, letra i para criptoactivos del mismo tipo), en la proporción recomprada, y se integran cuando se transmiten los recomprados. La compensación con años anteriores sigue el Art. 66. La aritmética de la recompra es la misma que Quoin aplica en los demás territorios, tomada de consultas de la DGT sobre la norma estatal paralela, que no vinculan a la Hacienda Foral.",
        alava:
          "Mismas ventas, con criterio FIFO en vez de AVCO, que es el que exige la declaración foral de Álava (NF 33/2013) y no el de la pestaña de Ventas. El coste de adquisición de cada lote se actualiza con los coeficientes del art. 45.2 según su año de compra, también cuando el resultado es pérdida. Las pérdidas con recompra en los dos meses anteriores o posteriores se difieren según el Art. 43 (letra g para valores homogéneos y, en las transmisiones desde el 1 de enero de 2025, letra i para criptoactivos del mismo tipo), en la proporción recomprada, y se integran cuando se transmiten los recomprados. La compensación con años anteriores sigue el Art. 66. La aritmética de la recompra es la misma que Quoin aplica en los demás territorios, tomada de consultas de la DGT sobre la norma estatal paralela, que no vinculan a la Hacienda Foral.",
        navarra:
          "Mismas ventas, con criterio FIFO en vez de AVCO, que es el que exige el IRPF de Navarra para valores homogéneos (DFLeg 4/2008, art. 43.2) y no el de la pestaña de Ventas. Las pérdidas de acciones y ETF con recompra en los dos meses anteriores o posteriores no computan según el art. 39.6.f, en la proporción recomprada, y se integran cuando se transmiten los recomprados. Los valores no cotizados tienen un año (art. 39.6.g), y Quoin no sabe en qué mercado cotiza cada valor. La norma navarra no menciona las criptomonedas: Quoin aplica FIFO por activo, y su pérdida computa entera porque la regla de recompra solo habla de valores o participaciones. Las permutas se valoran por el mayor de los dos valores (art. 43.1.h). Navarra no tiene coeficientes de actualización. La compensación entre bolsas y con años anteriores sigue el art. 54. La aritmética de la recompra es la misma que Quoin aplica en los demás territorios, tomada de consultas de la DGT sobre la norma estatal paralela.",
        comun:
          "Mismas ventas, con criterio FIFO en vez de AVCO, que es el que exige el IRPF (Ley 35/2006) y no el de la pestaña de Ventas. En criptomonedas, es FIFO por activo (DGT V1604-18 y V0975-22). Las pérdidas de acciones y ETF con recompra en los dos meses anteriores o posteriores no computan según el art. 33.5.f, en la proporción recomprada, y se integran cuando se transmiten los recomprados. Esa es la regla de los valores admitidos a negociación en un mercado regulado del EEE o equivalente (EE. UU. incluido, DGT V0778-25). Los no admitidos tienen un año (art. 33.5.g), y Quoin no sabe en qué mercado cotiza cada valor. Las criptomonedas no tienen regla de recompra: su pérdida computa entera. Las permutas se valoran por el mayor de los dos valores (art. 37.1.h, DGT V0999-18). La compensación entre bolsas y con años anteriores sigue el art. 49. La aritmética de la recompra sigue las consultas de la DGT V1403-21, V1117-21 y V3282-18.",
      } satisfies Record<Territory, string>,
      yearLabel: "Año fiscal",
      noYears:
        "No hay ventas ni rendimientos registrados todavía en ningún año.",
      summary: {
        netBase: "Base liquidable del ahorro",
        gainsBalance: "Saldo de ganancias y pérdidas",
        incomeBalance: "Saldo de rendimientos del capital mobiliario",
        pools: {
          bizkaia:
            "Los rendimientos del capital mobiliario y las ganancias y pérdidas se compensan solo dentro de su propia bolsa (Art. 66.1): la base es la suma de los saldos positivos.",
          gipuzkoa:
            "Los rendimientos del capital mobiliario y las ganancias y pérdidas se compensan solo dentro de su propia bolsa (Art. 66): la base es la suma de los saldos positivos.",
          alava:
            "Los rendimientos del capital mobiliario y las ganancias y pérdidas se compensan solo dentro de su propia bolsa (Art. 66): la base es la suma de los saldos positivos.",
          navarra:
            "Los rendimientos del capital mobiliario y las ganancias y pérdidas se integran cada uno en su bolsa. El saldo negativo de una compensa el positivo de la otra hasta el 25 % de ese positivo, y lo pendiente de años anteriores que su propia bolsa no absorba también, con el mismo límite del 25 % para todo el año (art. 54.2 y 54.3): la base es la suma de los saldos positivos.",
          comun:
            "Los rendimientos del capital mobiliario y las ganancias y pérdidas se integran cada uno en su bolsa. El saldo negativo de una compensa el positivo de la otra hasta el 25 % de ese positivo, y lo pendiente de años anteriores que su propia bolsa no absorba también, con el mismo límite del 25 % para todo el año (art. 49): la base es la suma de los saldos positivos.",
        } satisfies Record<Territory, string>,
        quota: "Cuota resultante",
        withheld: "Retenciones registradas",
        withheldNote:
          "Las retenciones son pagos a cuenta de todo el IRPF, no solo de la base del ahorro, y no se restan de la cuota. Suma lo retenido este año en intereses y dividendos cobrados en efectivo y en el saveback de Trade Republic, sin separar retenciones españolas y extranjeras.",
        interestWithoutWithholding:
          "Algún interés de este año no tiene retención registrada. Los intereses importados antes de esta versión pueden no traer su retención aunque la tuvieran: compruébalos con el extracto del bróker.",
        scaleBar: "Escala del ahorro · dónde cae tu base",
        scaleCut: "Tramo recortado: no está a escala",
        withheldTitle: "Retenciones",
        withheldShort:
          "Pagos a cuenta de todo el IRPF: se muestran aparte y no se restan de la cuota.",
        gainsTitle: "Ganancias y pérdidas",
        gains: "Ganancias",
        losses: "Pérdidas",
        consumed: "Compensado con pérdidas de años anteriores",
        incomeTitle: "Rendimientos del ahorro",
        exemptionUsed: (used: string, limit: string): string =>
          `Exención de dividendos: ${used} de ${limit} usados`,
        howTitle: "Cómo se calcula",
        how: {
          bizkaia:
            "FIFO por activo con coeficientes de actualización (art. 45.2), recompra de dos meses (Art. 43) y dos bolsas que no se cruzan (Art. 66): es una estimación, no tu declaración.",
          gipuzkoa:
            "FIFO por activo con coeficientes de actualización (art. 45.2), recompra de dos meses (Art. 43) y dos bolsas que no se cruzan (Art. 66): es una estimación, no tu declaración.",
          alava:
            "FIFO por activo con coeficientes de actualización (art. 45.2), recompra de dos meses (Art. 43) y dos bolsas que no se cruzan (Art. 66): es una estimación, no tu declaración.",
          navarra:
            "FIFO por activo, recompra de dos meses (art. 39.6.f) y dos bolsas que se cruzan hasta el 25 % (art. 54.2): es una estimación, no tu declaración.",
          comun:
            "FIFO por activo, recompra de dos meses (art. 33.5.f) y dos bolsas que se cruzan hasta el 25 % (art. 49): es una estimación, no tu declaración.",
        } satisfies Record<Territory, string>,
        scale: (source: string): string => `Escala aplicada: ${source}.`,
        scaleInForce: (year: number, territory: string): string =>
          `Se aplica la escala vigente desde ${year} en ${territory}. Si se aprueba una nueva para este año, la cuota cambiará.`,
        noScale:
          "Sin escala fiscal cargada para este año. No se puede calcular la cuota.",
        costUpdate: (source: string): string =>
          `Coste de adquisición actualizado con los coeficientes del art. 45.2: ${source}.`,
        costUpdateMissing: (year: number): string =>
          `Quoin no tiene la tabla de coeficientes de actualización de las ventas de ${year}: el coste de adquisición va sin actualizar. Si la Diputación ya la ha publicado, actualiza Quoin.`,
      },
      net: {
        own: "Resultado propio de las ventas del año",
        nonComputable: (citation: string): string =>
          `No computable por recompra (${citation})`,
        integrated: "Pérdidas diferidas que se integran este año",
        computable: "Neto computable del año",
        counts: (sales: number, affected: number): string =>
          `${sales} ${sales === 1 ? "venta" : "ventas"}` +
          (affected > 0 ? `, ${affected} con recompra` : ""),
      },
      salesTitle: "Ventas del año, orden FIFO",
      columns: {
        date: "Fecha",
        name: "Instrumento",
        quantity: "Uds",
        grossAmount: "Bruto",
        fees: "Comisiones",
        costBasis: "Coste",
        realizedPnL: "Resultado",
      },
      washSaleBadge: "Recompra",
      unlistedBadge: "Aviso",
      expand: "Ver detalle",
      collapse: "Ocultar detalle",
      lotsTitle: "Lotes FIFO consumidos",
      lotsColumns: {
        acquiredAt: "Adquirido",
        quantity: "Uds",
        unitCost: "Coste unitario",
        coefficient: "Coeficiente",
      },
      historicalCost: "Coste sin actualizar",
      updatedCost: "Coste actualizado",
      noCoefficient: "Sin tabla",
      washSaleReason: (
        source: string,
        repurchased: string,
        sold: string,
      ): string =>
        `${source}: se recompraron ${repurchased} de las ${sold} uds vendidas.`,
      ownDeferredReason: (share: string, amount: string): string =>
        `El ${share} de la pérdida (${amount}) no computa este año: queda diferida en las uds recompradas y se integrará cuando se vendan.`,
      minorDeferralReason: (share: string, cent: string): string =>
        `Hay compras del mismo activo dentro de la ventana de recompra (${share} de las uds vendidas): la pérdida que difieren es inferior a ${cent} y no cambia ninguna cifra.`,
      carriedOverReason: (amount: string): string =>
        `Las uds vendidas traían pérdida diferida de ventas anteriores, y ${amount} pasa a las nuevas uds recompradas, aunque esta venta sea con ganancia. La ganancia propia no se bloquea.`,
      windowOpenReason: (date: string): string =>
        `Ventana de recompra abierta hasta el ${date}: una compra del mismo activo hasta ese día todavía puede diferir esta pérdida, así que la cifra del año puede cambiar.`,
      unlistedReason: {
        bizkaia: (date: string): string =>
          `Criptomoneda vendida antes de 2025: la regla de recompra de criptoactivos (Art. 43.i) rige para las transmisiones desde el 1 de enero de 2025, así que la pérdida computa entera. Hay una nueva compra el ${date}, y parte de la doctrina aplicaría la regla de recompra en el año siguiente. No está resuelto y no cambia ninguna cifra.`,
        gipuzkoa: (date: string): string =>
          `Criptomoneda vendida antes de 2025: la regla de recompra de criptoactivos (Art. 43.i) rige para las transmisiones desde el 1 de enero de 2025, así que la pérdida computa entera. Hay una nueva compra el ${date}, y parte de la doctrina aplicaría la regla de recompra en el año siguiente. No está resuelto y no cambia ninguna cifra.`,
        alava: (date: string): string =>
          `Criptomoneda vendida antes de 2025: la regla de recompra de criptoactivos (Art. 43.i) rige para las transmisiones desde el 1 de enero de 2025, así que la pérdida computa entera. Hay una nueva compra el ${date}, y parte de la doctrina aplicaría la regla de recompra en el año siguiente. No está resuelto y no cambia ninguna cifra.`,
        navarra: (date: string): string =>
          `Criptomoneda vendida con pérdida y comprada de nuevo el ${date}. En Navarra la regla de recompra (art. 39.6) solo habla de valores o participaciones, y no hay un criterio publicado para criptoactivos. Quoin no difiere la pérdida: computa entera.`,
        comun: (date: string): string =>
          `Criptomoneda vendida con pérdida y comprada de nuevo el ${date}. En régimen común no hay regla de recompra específica para criptoactivos. Podría aplicarse el art. 33.5.e (recompra del mismo activo en el año siguiente), pero la DGT no lo ha resuelto. Quoin no difiere la pérdida: computa entera.`,
      } satisfies Record<Territory, (date: string) => string>,
      breakdown: {
        title: {
          "listed-security": "Recompra de valores homogéneos",
          "fungible-crypto": "Recompra de criptoactivos del mismo tipo",
          unclassified: "Recompra",
        } satisfies Record<RepurchaseAssetClass, string>,
        before: (months: number): string =>
          `Adquiridas en los ${months} meses anteriores`,
        remainingAfter: "Posición que queda tras la venta",
        repurchaseBefore:
          "Cuentan como recompra (anteriores que siguen en cartera)",
        repurchaseAfter: (months: number): string =>
          `Adquiridas en los ${months} meses posteriores`,
        repurchased: "Uds recompradas",
        share: "Parte no computable",
        nonComputable: "Pérdida no computable",
        carriedOver: "Pérdida diferida heredada que pasa",
        recipientsTitle: "Uds que reciben la pérdida diferida",
        recipientsColumns: {
          acquiredAt: "Adquiridas",
          quantity: "Uds",
          deferredLoss: "Pérdida diferida",
        },
      },
      integrationsTitle: "Pérdidas diferidas que se integran este año",
      integrationsBody: (citation: string): string =>
        `Se vendieron las uds recompradas sin nueva recompra en su ventana, así que la pérdida diferida computa ahora, como línea aparte del resultado de la venta (${citation}).`,
      integrationsColumns: {
        t: "Venta",
        name: "Instrumento",
        origin: "Pérdida de la venta del",
        amount: "Importe",
      },
      pendingTitle: (year: number): string =>
        `Pérdidas diferidas pendientes a 31 de diciembre de ${year}`,
      pendingBody: (citation: string): string =>
        `Siguen ligadas a uds en cartera. No cuentan en ningún año hasta que esas uds se vendan sin nueva recompra (${citation}).`,
      pendingGroupColumns: {
        saleDate: "Venta del",
        name: "Instrumento",
        acquisitions: "Adquisiciones",
        amount: "Importe",
      },
      pendingDetailColumns: {
        acquiredAt: "Uds adquiridas",
        amount: "Importe",
      },
      belowCent: (cent: string): string => `< ${cent}`,
      acquisitionsCount: (count: number): string =>
        count === 1 ? "1 adquisición" : `${count} adquisiciones`,
      empty: {
        title: "Sin ventas en este año",
        body: "Elige otro año fiscal en el desplegable.",
        incomeBody:
          "Este año no tiene ventas, pero sí rendimientos: sus cifras están en el resumen y más abajo.",
      },
      savingsIncome: {
        title: "Rendimientos del capital mobiliario",
        body: {
          bizkaia:
            "Intereses y dividendos cobrados en efectivo, y el saveback de Trade Republic, que el bróker declara como rendimiento de cuenta. Importes en bruto. Se compensan solo entre sí, y un saldo negativo se arrastra a los años siguientes (Art. 66.1.a).",
          gipuzkoa:
            "Intereses y dividendos cobrados en efectivo, y el saveback de Trade Republic, que el bróker declara como rendimiento de cuenta. Importes en bruto. Se compensan solo entre sí, y un saldo negativo se arrastra a los años siguientes (Art. 66).",
          alava:
            "Intereses y dividendos cobrados en efectivo, y el saveback de Trade Republic, que el bróker declara como rendimiento de cuenta. Importes en bruto. Se compensan solo entre sí, y un saldo negativo se arrastra a los años siguientes (Art. 66).",
          navarra:
            "Intereses y dividendos cobrados en efectivo, y el saveback de Trade Republic, que el bróker declara como rendimiento de cuenta. Importes en bruto. Un saldo negativo compensa las ganancias patrimoniales hasta el 25 % de su saldo positivo, y lo que quede se arrastra a los años siguientes (art. 54.2 y 54.3).",
          comun:
            "Intereses y dividendos cobrados en efectivo, y el saveback de Trade Republic, que el bróker declara como rendimiento de cuenta. Importes en bruto. Un saldo negativo compensa las ganancias patrimoniales hasta el 25 % de su saldo positivo, y lo que quede se arrastra a los años siguientes (art. 49.1.a).",
        } satisfies Record<Territory, string>,
        count: "Cobros",
        gross: "Bruto del año",
        byType: {
          interest: "Intereses",
          saveback: "Saveback",
          dividends: "Dividendos",
        },
        exempt: "Dividendos exentos",
        decemberInterest:
          "Los intereses de diciembre se cobran el 1 de enero y cuentan para este año.",
        exemptNote: (source: string, limit: string) =>
          `Los dividendos de acciones están exentos hasta ${limit} al año, pero los de ETF y fondos no (${source}). Salen del saldo, pero sus retenciones siguen en las registradas. No se comprueba la regla de los dos meses.`,
        finalNet: "Saldo tras el arrastre",
      },
      inKind: {
        title: "Ingresos en especie",
        body: "Ingresos recibidos en participaciones que no entran en la bolsa de rendimientos (como las recompensas de cripto). Clasificación fiscal pendiente de verificar: no se suman a ninguna cifra de esta vista.",
        count: "Recepciones",
        gross: "Valor al recibirlas",
        withheld: "Retenido",
      },
      carryforwardTitle: (years: number, citation: string) =>
        `Arrastre de pérdidas patrimoniales, últimos ${years} años (${citation})`,
      carryforwardColumns: {
        year: "Año",
        ownNet: "Neto propio",
        consumedFromCarryforward: "Consumido del arrastre",
        crossOffset: "Cruce del año con rendimientos",
        absorbedFromOther: "Pendiente de rendimientos absorbido",
        crossedToOther: "Pendiente compensado con rendimientos",
        finalNet: "Neto final",
        pendingLossRemaining: "Pérdida pendiente",
      },
    },
  },
  opportunity: {
    title: "Coste de oportunidad",
    headlinePre: "Tu cartera frente a",
    headlinePost: "con las mismas compras, fechas y comisiones",
    about: "Sobre el coste de oportunidad",
    intro: (symbol: string): string =>
      `Qué habría pasado si cada compra hubiera ido al índice (${symbol}) en vez del activo que elegiste: mismas fechas, mismos importes y las mismas comisiones a ambos lados. Lo que sobra o falta es selección de activos, no coste de operar.`,
    taxWarning:
      "El contrafactual nunca vende, así que tampoco tributa: las ganancias que sí generaron tus ventas reales pagan impuestos que aquí no se descuentan. La cifra es una referencia de qué tal fue la selección de activos, no una comparación fiscalmente perfecta.",
    nominal:
      "Todas las cifras son nominales, sin ajustar por inflación: la comparación es entre dos destinos del mismo dinero, y el IPC afecta igual a los dos.",
    stats: {
      real: { label: "Cartera real", sub: "Valor de hoy más lo ya vendido" },
      benchmark: { label: "Contrafactual", sub: "Todo al índice, sin vender" },
      difference: { label: "Diferencial", sub: "Real menos contrafactual" },
      realMwr: { label: "MWR real", sub: "ponderada por dinero" },
      benchmarkMwr: {
        label: "MWR contrafactual",
        sub: "mismo dinero, otro destino",
      },
      mwrDifference: {
        label: "Diferencia de MWR",
        sub: "Real menos contrafactual",
      },
      unavailable: "sin solución",
    },
    proceeds: (amount: string): string =>
      `La cartera real incluye ${amount} de ventas ya cobradas: el contrafactual nunca vende, así que dejarlas fuera le regalaría cada euro que realizaste.`,
    table: {
      title: "Por posición",
      note: "Cada línea compara lo que ese instrumento vale hoy (más lo que cobraste al venderlo) con lo que ese mismo dinero valdría en el índice. Las líneas suman el diferencial total.",
      noteTitle: "Cómo se lee esta tabla",
      instrument: "Instrumento",
      contributed: "Aportado",
      real: "Real",
      benchmark: "Contrafactual",
      difference: "Diferencial",
    },
    truncated: (n: ExcludedNotice): string => {
      const one = n.count === 1;
      return `El histórico de ${n.symbol} empieza el ${n.day}. ${n.count} ${one ? "compra anterior" : "compras anteriores"} (${n.amount}) no ${one ? "compra" : "compran"} nada en el contrafactual: interpolar un precio que nadie publicó sería inventarlo. ${one ? "Sigue" : "Siguen"} contando en la cartera real, así que el diferencial la favorece en esa medida. Abre ${n.symbol} en ${n.instruments}, elige un rango que llegue a ${one ? "esa compra" : "esas compras"} y pulsa «${n.redownload}».`;
    },
    stale: (n: ExcludedNotice): string => {
      const one = n.count === 1;
      return `El último cierre de ${n.symbol} es del ${n.day}. ${n.count} ${one ? "compra hecha" : "compras hechas"} más de una semana después de ese cierre (${n.amount}) no ${one ? "compra" : "compran"} nada en el contrafactual. ${one ? "Sigue" : "Siguen"} contando en la cartera real, así que el diferencial la favorece en esa medida. Pulsa «${n.refresh}» en ${n.portfolio}. Si no ves el botón, abre ${n.symbol} en ${n.instruments} y pulsa «${n.redownload}».`;
    },
    gaps: (n: Omit<ExcludedNotice, "day">): string => {
      const one = n.count === 1;
      return `${n.count} ${one ? "compra cae" : "compras caen"} en un hueco de más de una semana sin cierres de ${n.symbol} (${n.amount}). No ${one ? "compra" : "compran"} nada en el contrafactual. ${one ? "Sigue" : "Siguen"} contando en la cartera real, así que el diferencial la favorece en esa medida. Abre ${n.symbol} en ${n.instruments} y pulsa «${n.redownload}». Si el hueco sigue, la fuente no tiene esas sesiones.`;
    },
    unpriced: (names: string): string =>
      `Sin precio utilizable: ${names}. Se excluyen de los dos lados, porque contar su coste sin su valor inventaría una pérdida.`,
    unmapped: (symbol: string): string =>
      `Ningún instrumento está mapeado a ${symbol}, así que no hay índice contra el que comparar. Elige en Ajustes uno de tus instrumentos con histórico de precios.`,
    noHistory: (symbol: string): string =>
      `${symbol} no tiene histórico de precios que se pueda valorar en euros. En Instrumentos, pulsa «${REDOWNLOAD}» en su fila con el rango más largo.`,
    chooseBenchmark: "Elegir otro índice en Ajustes",
    empty: {
      title: "Sin compras todavía",
      body: "Importa tus movimientos para poder reproducirlos contra el índice.",
    },
  },
  ter: {
    title: "Coste del TER",
    about: "Sobre el coste del TER",
    intro:
      "Lo que te cuesta al año la gestión de tus fondos, y cuánto suma ese coste proyectado hacia delante. El TER lo escribes tú en la pantalla de instrumentos: no viene en ningún extracto, y un instrumento sin dato se queda fuera del ponderado en vez de contar como gratis.",
    weighted: {
      label: "TER ponderado",
      sub: (coverage: string): string =>
        `Sobre el ${coverage} de tu valor con TER conocido`,
    },
    annual: { label: "Coste anual", sub: "Al ritmo de hoy, un año" },
    coverageOf: "de",
    coverageSuffix: "tienen TER en ficha",
    unknown: (names: string): string =>
      `Sin TER en ficha, fuera del ponderado y del coste acumulado, que es un suelo: ${names}.`,
    none: {
      title: "Ningún instrumento tiene TER",
      body: "Anota el TER de tus fondos en la pantalla de instrumentos y esta pantalla empezará a decir algo.",
    },
    projected: {
      title: (years: number): string =>
        `Coste acumulado a ${years} ${years === 1 ? "año" : "años"}`,
      note: "El precio de un fondo ya viene neto de su TER: así funciona un fondo. Así que aquí no se resta nada, se simula el gemelo que no cobrara comisión y se compara camino a camino, mes sorteado a mes sorteado. La diferencia es la comisión, no ruido de muestreo.",
      noteTitle: "Cómo se calcula este coste",
      p10: { label: "Escenario malo", sub: "percentil 10" },
      p50: { label: "Escenario central", sub: "mediana" },
      p90: { label: "Escenario bueno", sub: "percentil 90" },
      horizonPre: (years: number): string =>
        `${years} ${years === 1 ? "año" : "años"} aportando`,
      horizonPost: "al mes, sobre lo que ya tienes.",
    },
    unavailable: {
      "no-target":
        "Sin objetivo vigente no hay plan que proyectar, así que el coste acumulado no se puede calcular. La cifra anual de arriba sí vale.",
      "no-window":
        "Los instrumentos del plan no comparten ni un mes de histórico, así que no hay nada que remuestrear.",
      "thin-window": (months: number, name: string): string =>
        `El histórico común es de ${months} meses y hacen falta 60. El que manda es ${name}: amplíalo en Instrumentos con «${REDOWNLOAD}».`,
    },
    table: {
      title: "Por posición",
      only: "Solo instrumentos con TER en ficha",
      instrument: "Instrumento",
      value: "Valor",
      ter: "TER",
      costShare: "Peso en el coste",
      annualCost: "Coste anual",
      unknown: "Sin dato",
    },
    link: "Ver coste del TER",
  },
  instrument: {
    viewFallback: "Activo",
    units: (n: string): string => `${n} uds`,
    value: "Valor",
    unrealizedPnL: "Resultado latente",
    kpis: {
      twr: "TWR",
      mwr: "MWR / TIR",
      openCost: {
        label: "Coste de lo que tienes",
        sub: "coste medio de lo que queda",
      },
      totalInvested: {
        label: "Total aportado",
        sub: "lo que pusiste tú, incluido lo vendido, sin contar recompensas",
      },
      buyCount: { label: "Aportaciones", sub: "compras realizadas" },
      avgBuyAmount: { label: "Importe medio", sub: "por aportación" },
      ter: {
        label: "TER",
        sub: "Coste anual del fondo, de su ficha. Se anota en Instrumentos.",
        value: (ter: string): string => `${ter} anual`,
        none: "Sin TER en ficha",
      },
      composition: {
        label: "Composición",
        value: (count: string, day: string | null): string =>
          day === null
            ? `${count} posiciones`
            : `${count} posiciones · dato del ${day}`,
        none: "Sin composición importada",
      },
    },
    priceChart: {
      title: "Precio y operaciones",
      price: "Precio",
      avgCost: "Coste medio",
      avgCostAt: (value: string): string => `Tu coste medio · ${value}`,
      buy: "Compra",
      sell: "Venta",
      empty: "Sin operaciones registradas.",
      noPrice:
        "Sin histórico de precio todavía. En Instrumentos, asígnale un símbolo o vuelve a descargar su histórico.",
    },
    ivvChart: {
      title: "Coste frente a valor",
      invested: "Coste",
      value: "Valor",
      building:
        "El valor se irá dibujando conforme el histórico de precio se acumule.",
    },
    position: "Tu posición",
    chartView: { label: "Gráfico", price: "Precio", position: "Tu posición" },
    movements: {
      title: "Movimientos de este activo",
      seeAll: "Ver todos",
    },
    notFound: {
      title: "Instrumento no encontrado",
      body: "No hay ningún instrumento con ese identificador.",
      back: "Volver a la cartera",
    },
  },
  meta: {
    summary: {
      title: "Resumen · Quoin",
      description: "Valor y evolución de tu cartera",
    },
    portfolio: {
      title: "Cartera · Quoin",
      description: "Tus posiciones actuales",
    },
    allocation: {
      title: "Asignación · Quoin",
      description: "Exposición real por transparencia",
    },
    movements: {
      title: "Movimientos · Quoin",
      description: "Tu registro completo de operaciones",
    },
    realized: {
      title: "Realizado · Quoin",
      description: "Resultado de tus ventas cerradas",
    },
    opportunity: {
      title: "Coste de oportunidad · Quoin",
      description: "Tus flujos reales, comprados en el índice",
    },
    ter: {
      title: "Coste del TER · Quoin",
      description: "Lo que cuesta la gestión de tus fondos",
    },
    target: {
      title: "Objetivo · Quoin",
      description: "Objetivo de aportación mensual",
    },
    projection: {
      title: "Proyección · Quoin",
      description: "Hacia dónde puede ir tu plan",
    },
    instruments: {
      title: "Instrumentos · Quoin",
      description: "Clasificación de instrumentos",
    },
    instrument: { title: "Detalle de activo · Quoin", description: "" },
    settings: {
      title: "Ajustes · Quoin",
      description: "Cómo se muestra Quoin en este dispositivo",
    },
  },
  a11y: {
    mainNav: "Principal",
  },
  labels: {
    thesis: THESIS_LABELS,
    thesisDescription: THESIS_DESCRIPTIONS,
    thesisNone: "Sin tesis",
    thesisNoneDescription: "Aún no has decidido por qué lo tienes.",
    instrumentType: TYPE_LABELS,
    exposureKind: EXPOSURE_KIND_LABELS,
    exposureKindFallback: "Sin clasificar",
    residence: {
      bizkaia: "Bizkaia",
      gipuzkoa: "Gipuzkoa",
      alava: "Álava",
      navarra: "Navarra",
      comun: "Régimen común",
      canarias: "Régimen común · Canarias",
    } satisfies Record<Residence, string>,
    residenceInline: {
      bizkaia: "Bizkaia",
      gipuzkoa: "Gipuzkoa",
      alava: "Álava",
      navarra: "Navarra",
      comun: "régimen común",
      canarias: "régimen común · Canarias",
    } satisfies Record<Residence, string>,
  },
};
