# Part 1: Cloud and PaaS Reflection

**IT 412 Platform Technologies | Final Project | Group: Balba, Aeron Joseph F.; Balahadia, Ryan F.; Olivar, Cedric James M.; Ramos, Jhon Daryl O.; Reynancia, Julius S.; Garcia, Christine Mae S.**

## Why we chose PaaS (Render) over IaaS

Our project is a small Node.js web app with a REST API and a cloud database. We deployed it on **Render**, a Platform as a Service, instead of renting virtual machines from an IaaS provider such as AWS EC2 or a DigitalOcean droplet.

The deciding factor is the **Shared Responsibility Model**: the more of the stack the provider manages, the less we have to. On IaaS the provider only secures the physical data center, hardware, and virtualization layer. We would still own the operating system, security patches, firewall rules, SSH access, the Node.js runtime, a reverse proxy, HTTPS certificates, process management, and scaling. On PaaS, Render also handles the operating system, runtime, TLS certificates, networking, and build and deploy automation. We are responsible only for our **application code, our data, and our configuration** (for example, keeping the database password in an environment variable instead of in GitHub).

| Layer | IaaS (VM) | PaaS (Render) |
|---|---|---|
| Physical data center, hardware | Provider | Provider |
| Virtualization | Provider | Provider |
| Operating system and patches | **Us** | Provider |
| Runtime (Node.js), web server | **Us** | Provider |
| HTTPS certificates, networking | **Us** | Provider |
| Build and deployment pipeline | **Us** | Provider (auto-deploy from GitHub) |
| Application code | **Us** | **Us** |
| Data and access control | **Us** | **Us** |

Reasons PaaS fits this project:

- **Focus on the app.** Our learning goal is building and deploying an application, not administering Linux servers.
- **Faster delivery.** A `git push` triggers an automated build and a live `.onrender.com` URL with HTTPS, with no server setup.
- **Lower security burden.** Unpatched operating systems and open ports are common causes of breaches on self-managed VMs, and Render takes that risk off us.
- **Free tier and easy scaling.** The free instance type is enough for a class project, and the app can be scaled later without rebuilding servers.

Trade-offs we accept: less control over the operating system and installed software, some vendor lock-in, and free instances that sleep when idle (so the first request after inactivity is slow). For a simple web app these are acceptable, whereas IaaS would suit workloads needing custom OS-level configuration.

The same logic applies to the database: **MongoDB Atlas** is a managed service (DBaaS), so backups, patching, and replication are handled by the provider, and we only manage our data and database user credentials.

## System diagram

```mermaid
flowchart LR
    A["Client<br/>Web browser"] -- "HTTPS request" --> B["Render PaaS<br/>Node.js + Express Web Service<br/>(.onrender.com)"]
    B -- "JSON response / HTML" --> A
    B -- "MongoDB driver<br/>(TLS, MONGODB_URI)" --> C[("MongoDB Atlas<br/>Managed cloud database")]
    C -- "Query results" --> B
    D["GitHub repository"] -- "git push triggers<br/>automated build and deploy" --> B
```
