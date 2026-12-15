class SingleServerQueueSimulator {
  #iaSegments;
  #serviceSegments;
  #table = [];
  #metrics = null;

  constructor(interarrivalDist, serviceDist) {
    this.#iaSegments = this.#buildSegments(interarrivalDist);
    this.#serviceSegments = this.#buildSegments(serviceDist);
  }

  run(customerCount) {
    this.#simulate(customerCount);
    this.#calculateMetrics();
    this.#printResults();
  }
  // probabilities from 1 to 1000, to make it easy to pick random ranges
   #buildSegments(distribution) {
    let cumulative = 0; // بيجمع الإحتمالات تدريجيا
    let previousEnd = 0; // بيحتفظ بنهاية الرينج السابق

    return distribution.map((item) => {
      cumulative += item.probability;
      const segmentEnd = Math.round(cumulative * 1000); 

      const segment = {
        value: item.value,
        start: previousEnd + 1,
        end: segmentEnd,
      };

      previousEnd = segmentEnd;
      return segment;
    });
  }

  // generates a random number using Math.random() finds which range it is in.
  #getRandomValue(segments) {
    let digits = Math.floor(Math.random() * 1000);
    if (digits === 0) digits = 1000;

    const matched = segments.find(
      (seg) => digits >= seg.start && digits <= seg.end,
    );
    return matched ? matched.value : segments[segments.length - 1].value;
  }

  // The simulation function
  #simulate(customerCount) {
    this.#table = [];
    let previousArrivalTime = 0;
    let previousServiceEnd = 0; // this helps to find the time the server will be free to serv the next customer.

    for (let i = 0; i < customerCount; i++) {
      // Because js is zero indexed
      const customerNumber = i + 1;

      // Calculates interArrivalTime
      const interarrivalTime =
        i === 0 ? null : this.#getRandomValue(this.#iaSegments);
        // calculates the arrival time of each customer, if it is the first customer, then the AT = 0.
      const arrivalTime = i === 0 ? 0 : previousArrivalTime + interarrivalTime;

      const serviceTime = this.#getRandomValue(this.#serviceSegments);

      // if i === 0 (It's the first customer, then serviceBegins at 0, else, we take the max value of these two as the serviceBegin time for the customer)
      const serviceBegins =
        i === 0 ? arrivalTime : Math.max(arrivalTime, previousServiceEnd);
      const serviceEnds = serviceBegins + serviceTime;

      const waitingTime = serviceBegins - arrivalTime;
      const timeInSystem = waitingTime + serviceTime;
      // if it's the first customer, then no idle time, else we take the max num between the two
      const idleTime =
        i === 0 ? 0 : Math.max(0, serviceBegins - previousServiceEnd);

      this.#table.push({
        Customer: customerNumber,
        InterarrivalTime: interarrivalTime ?? "-",
        ArrivalTime: arrivalTime,
        ServiceTime: serviceTime,
        ServiceBegins: serviceBegins,
        ServiceEnds: serviceEnds,
        WaitingTime: waitingTime,
        TimeInSystem: timeInSystem,
        IdleTime: idleTime,
      });

      previousArrivalTime = arrivalTime;
      previousServiceEnd = serviceEnds;
    }
  }

  #calculateMetrics() {
    const count = this.#table.length;
    if (count === 0) {
      this.#metrics = {};
      return;
    }

    const totalWait = this.#table.reduce((sum, r) => sum + r.WaitingTime, 0);
    const totalService = this.#table.reduce((sum, r) => sum + r.ServiceTime, 0);
    const totalSystem = this.#table.reduce((sum, r) => sum + r.TimeInSystem, 0);
    const totalIdle = this.#table.reduce((sum, r) => sum + r.IdleTime, 0);

    const waitingCustomers = this.#table.filter((r) => r.WaitingTime > 0);
    const waitSumForWaiters = waitingCustomers.reduce(
      (sum, r) => sum + r.WaitingTime,
      0,
    );
    const totalSimTime = this.#table[count - 1].ServiceEnds;

    this.#metrics = {
      avgWaitingTime: totalWait / count,
      avgTimeInSystem: totalSystem / count,
      probOfWaiting: waitingCustomers.length / count,
      avgWaitingTimeIfWaits:
        waitingCustomers.length > 0
          ? waitSumForWaiters / waitingCustomers.length
          : 0,
      serverUtilization: totalSimTime > 0 ? totalService / totalSimTime : 0,
      probOfIdleServer: totalSimTime > 0 ? totalIdle / totalSimTime : 0,
    };
  }

  #printResults() {
    console.table(this.#table);
    console.log("\n=== Performance Measures ===");
    console.log(
      `Average waiting time: ${this.#metrics.avgWaitingTime.toFixed(2)}`,
    );
    console.log(
      `Average time in system: ${this.#metrics.avgTimeInSystem.toFixed(2)}`,
    );
    console.log(
      `Probability of waiting: ${this.#metrics.probOfWaiting.toFixed(2)}`,
    );
    console.log(
      `Average waiting time of those who wait: ${this.#metrics.avgWaitingTimeIfWaits.toFixed(2)}`,
    );
    console.log(
      `Server utilization: ${this.#metrics.serverUtilization.toFixed(2)}`,
    );
    console.log(
      `Probability of idle server: ${this.#metrics.probOfIdleServer.toFixed(2)}`,
    );
  }
}

// المدة بين وصول عميل والعميل اللي قبله
// احتمال إن الفرق بين وصول عميل والعميل اللي بعده يكون 1 وحدة زمنية هو %12.5
const interarrivalDist = [
  { value: 1, probability: 0.125 },
  { value: 2, probability: 0.125 },
  { value: 3, probability: 0.125 },
  { value: 4, probability: 0.125 },
  { value: 5, probability: 0.125 },
  { value: 6, probability: 0.125 },
  { value: 7, probability: 0.125 },
  { value: 8, probability: 0.125 },
];

// the range is from 0 - 1000, and from every range we get the service time.
// المدة اللي السيرفر محتاجها عشان يخدم العميل
// احتمال إن السيرفر يحتاج 3 وحدات زمنية لخدمة العميل هو %30
const serviceDist = [
  { value: 1, probability: 0.1 },
  { value: 2, probability: 0.2 },
  { value: 3, probability: 0.3 },
  { value: 4, probability: 0.25 },
  { value: 5, probability: 0.1 },
  { value: 6, probability: 0.05 },
];

const simulator = new SingleServerQueueSimulator(interarrivalDist, serviceDist);
simulator.run(20);
