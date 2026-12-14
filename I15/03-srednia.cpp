//01-hello.cpp -o 01-hello-wykonywalny
//./01-hello-wykonywalny
#include <iostream>
int main() {
int iloscOcen;
double oceny;
double suma = 0;

std::cout << "ile ocen podajesz?" << std::endl;
std::cin >> iloscOcen;

if (iloscOcen == 0) {
   std::cout << "Liczba ocen nie moze wynosic zero ani byc ujemna" << std::endl;
return 0;
}

for (int i = 1; i <= iloscOcen; i++) {
	std::cout << "ocena" << i << std::endl;
	std::cin >> oceny;
	if (oceny == 0) {
	std::cout << "Ocena nie moze byc ujemna ani wynosic zero" << std::endl;
	return 0;}
	suma = suma + oceny;
}

std::cout << "Suma ocen: " << std::endl;
std::cout << suma << std::endl;

double srednia = suma/iloscOcen;

std::cout << "Srednia:" << std::endl;
std::cout << srednia;
return 0;
}